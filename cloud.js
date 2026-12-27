import {sitePath} from './paths.js';
import config from './deployment.js';
export {config};
export const configured=!!config.url&&config.authReady===true;
const callback=new URL(sitePath('/auth/callback/'),location.origin).href;
export let client,user,authMessage='';
const entry=sitePath('/account/');
const target=location.pathname;
export const goAccount=()=>location.assign(entry);
export async function login(provider,link=false){
  const options={redirectTo:callback};
  const {error}=link?await client.auth.linkIdentity({provider,options}):await client.auth.signInWithOAuth({provider,options});
  if(error)throw error;
}
if(configured){
  const library='./supabase-sdk.js';
  const {createClient}=await import(library);
  client=createClient(config.url,config.key,{auth:{flowType:'pkce',detectSessionInUrl:false,persistSession:true,autoRefreshToken:true}});
  if(target===sitePath('/auth/callback/')){
    const params=new URLSearchParams(location.search);
    history.replaceState(null,'',target);
    try{
      if(params.has('error'))throw Error('Cancelled');
      const code=params.get('code');
      if(!code||(await client.auth.exchangeCodeForSession(code)).error)throw Error();
      location.replace(sitePath('/dashboard/'));
    }catch{authMessage='Sign-in was cancelled or the link expired. Please try again in this browser.'}
  }
  const session=(await client.auth.getSession()).data.session;
  user=session?.user;
  if(user&&session.expires_at*1000<=Date.now()&&navigator.onLine){
    authMessage='Your session expired. Sign in again to continue.';
    await client.auth.signOut({scope:'local'});user=null;
  }
  const ensure=(_event,s)=>{
    if((s?.user?.id||'')!==(user?.id||'')){
      document.documentElement.style.visibility='hidden';
      location.reload();
    }
  };
  client.auth.onAuthStateChange(ensure);
  addEventListener('pageshow',async e=>{if(e.persisted)ensure('restore',(await client.auth.getSession()).data.session)});
}
export const guest=configured&&!user;
if((guest&&[sitePath('/dashboard/'),sitePath('/settings/')].includes(target))||(!user&&target===sitePath('/library/'))){
  document.documentElement.style.visibility='hidden';location.replace(entry);
}
if(guest)document.body.classList.add('guest');
export async function api(action,fields={}){
  if(!user)throw Error('Sign in to continue.');
  const {data,error}=await client.functions.invoke('study',{body:{action,account:user.id,...fields}});
  if(error)throw Error(error.context?.status===401?'Session expired. Sign in again.':'Could not reach the study service. Try again.');
  return data;
}
