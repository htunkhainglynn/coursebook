import {client,user} from './cloud.js';
import {sync} from './store.js';
import {fresh,validPreset,unlockedGear} from './journey-rules.js';
import {items} from './awards.js';
import {perform} from './performance.js';

export let journal=fresh();
let revision=0;
const onPage=!!document.getElementById('journey');
async function invoke(op,fields={}){
  const {data,error}=await client.functions.invoke('journey',{body:{account:user.id,revision,op,...fields}});
  if(error)throw Error('Could not reach Bit’s Journey. Check your connection and try again.');
  if(data.conflict)throw Error('Your journey changed on another device. Reload to see the latest version.');
  if(data.invalid)throw Error('Check your answers, eligibility or outfit. Use a unique preset name and up to five compatible items.');
  return data;
}
export async function journey(op='read',fields={}){
  if(!user)return;
  if((op==='start'||op==='preset')&&!await sync())throw Error('Sync your study records before starting a test.');
  if(op==='summary'){
    const summary=await invoke(op);
    Object.assign(journal,summary);
  }else{
    const result=await invoke(op,fields);
    if(result.revision<revision)return;
    revision=result.revision;
    journal=result.journal;
  }
  window.dispatchEvent(new Event('bit-outfit'));
}
export function withGifts(ids){
  const gear=unlockedGear(journal,[]);
  const gifts=gear.filter(g=>journal.equipped.includes(g.id));
  const slot=s=>s==='signal'?'head':s;
  const keep=ids.filter(id=>!gifts.some(g=>slot(g.slot)===slot(items.find(i=>i.id===id)?.slot)));
  return [...gifts.map(g=>g.id),...keep].slice(0,5);
}
export function routineFor(events,awards){
  const earned=awards.filter(a=>a.earned).map(a=>a.id);
  for(const event of events){
    const preset=journal.presets.find(p=>p.id===journal.bindings[event]);
    if(validPreset(journal,preset,earned))return preset;
  }
}
export function playEvent(bit,event,awards){
  const preset=routineFor([event,'default'],awards);
  if(preset&&!bit.hidden&&!bit.playingVideo)perform(bit,preset,preset.name);
}
if(user&&!onPage){
  const refresh=()=>journey('summary').catch(()=>{});
  refresh();
  addEventListener('focus',refresh);
}
