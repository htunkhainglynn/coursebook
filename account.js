import {api,client,config,configured,user,login,authMessage} from './cloud.js';
import {data,read,put,localKey,sync,legacyPreview,mergeLocal,clearProfile,write} from './store.js';
import {sitePath} from './paths.js';
import {defaults} from './reminders.js';
import {$,h} from './timer.js';

const section=$('#account'),providers=['google','github'];
const label=p=>p==='google'?'Google':'GitHub';
const logo=p=>`<span class="provider-mark ${p}"><img alt="" src="${sitePath(p==='google'?'/google.png':'/github.svg')}"></span>`;
const symbols={
  library:'M4 4h4v16H4zM8 4h4v16H8zM13 5l4-1 4 15-4 1z',
  export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  bell:'M4 17h16l-2-3V9a6 6 0 0 0-12 0v5zM10 20q2 2 4 0M12 2v1',
  manage:'M3 7h10m4 0h4M3 17h4m4 0h10M13 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  exit:'M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5',
  arrow:'m9 6 6 6-6 6'
};
const glyph=name=>`<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[name]}"/></svg>`;
const row=(symbol,title,description='')=>`${glyph(symbol)}<span>${title}${description?`<small>${description}</small>`:''}</span>${glyph('arrow')}`;
const privacy=`<a class="account-privacy" href="${sitePath('/privacy/')}">Privacy and your data</a>`;
function notice(target,action){
  return async e=>{
    e.preventDefault();
    const btn=e.currentTarget;
    btn.disabled=true;
    try{await action()}catch(error){target.textContent=error.message||'Please try again.'}
    finally{btn.disabled=false}
  };
}
function importOffer(){
  const records=legacyPreview();
  const marker=localKey('imported');
  const history=records.filter(r=>!r.data.deleted&&r.bucket!=='settings');
  if(!history.length||read(marker))return;
  const el=$('#migration');
  el.hidden=false;
  const counts={};
  for(const r of history)(counts[r.bucket]??=[]).push(r);
  el.innerHTML=`<h2>Bring your local history?</h2><p>Import into ${h(user.email)}. Only continue if these are your records.</p>
    <p>${Object.entries(counts).map(([k,v])=>v.length+' '+k).join(' · ')}</p>
    <details><summary>Preview records</summary><ul>${history.map(r=>`<li>${h(r.data.title||r.data.id)}</li>`).join('')}</ul></details>
    <p>Newer records win. A local copy stays in this browser.</p><button class="action">Import and verify</button>
    <button class="plain">Skip</button><p role="status"></p>`;
  const msg=$('[role=status]',el);
  $('.plain',el).onclick=()=>{put(marker,'skipped');el.hidden=true};
  $('.action',el).onclick=notice(msg,async()=>{
    if(!await sync())throw Error('Reconnect to check the account first.');
    mergeLocal(records);
    if(!await sync())throw Error('Import queued. Reconnect and retry.');
    const snapshot=await api('export');
    const versions=new Map(snapshot.records.map(r=>[r.bucket+'/'+r.data.id,r.data.updated]));
    if(!records.every(r=>versions.get(r.bucket+'/'+r.data.id)>=r.data.updated))throw Error('Verification incomplete. Your local backup is safe.');
    put(marker,'verified');
    el.textContent='Your import was verified. The original records are still on this device.';
  });
}
const sub=async()=>('serviceWorker' in navigator&&'PushManager' in window)?(await navigator.serviceWorker.getRegistration())?.pushManager?.getSubscription():null;
async function disable(){
  const s=await sub();
  if(s){await api('unsubscribe',{endpoint:s.endpoint});await s.unsubscribe()}
}
function pushControls(el){
  const prefs=data.reminders.main||defaults;
  const labels={daily:'Daily reminder',missed:'Missed study day',lecture:'Missed lecture',weekly:'Sunday summary',award:'New achievements'};
  el.innerHTML=`<p>Up to one reminder per study day. Enable reminders on each device you use.</p>
  <form class="remind-form">
    <label>Time <input name="time" required type="time" value="${h(data.settings.time)}"></label>
    <label>Time zone <select name="zone"></select></label>
    <fieldset class="reminder-days"><legend>Study days</legend>${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((n,i)=>`<label><input type="checkbox" name="days" value="${i}" ${data.settings.days.includes(i)?'checked':''}> ${n}</label>`).join(' ')}</div>
    <label>Quiet from <input type="time" required name="start" value="${h(prefs.start)}"></label>
    <label>Until <input type="time" required name="end" value="${h(prefs.end)}"></label>
    <fieldset class="reminder-kinds"><legend>What to send</legend>${Object.entries(labels).map(([k,label])=>`<label><input name="${k}" type="checkbox" ${prefs[k]?'checked':''}> ${label}</label>`).join('')}</fieldset>
    <button class="plain" type="submit">Save schedule</button>
  </form><div class="tools"><button class="action" id="opt">Enable on this device</button><button id="test" class="plain">Test notification</button><button id="disable" class="plain">Disable here</button></div><p role="status"></p>`;
  const status=$('[role=status]',el),form=$('form',el);
  for(const zone of new Set([data.settings.zone,'UTC',...Intl.supportedValuesOf('timeZone')]))form.elements.zone.add(new Option(zone,zone));
  function save(){
    const fd=new FormData(form);
    const days=fd.getAll('days').map(Number);
    if(fd.get('start')===fd.get('end')||!days.length)throw Error('Choose study days and distinct quiet hours.');
    const schedule=[...data.settings.schedule,{at:Date.now(),days}];
    write('settings',{...data.settings,time:fd.get('time'),zone:fd.get('zone'),days,schedule});
    write('reminders',{id:'main',start:fd.get('start'),end:fd.get('end'),...Object.fromEntries(Object.keys(labels).map(k=>[k,fd.has(k)]))});
  }
  form.onsubmit=notice(status,async()=>{save();status.textContent=await sync()?'Schedule saved.':'Queued for sync.'});
  $('#opt').onclick=notice(status,async()=>{
    if(!('PushManager' in window)||!('Notification' in window))throw Error('Push is unavailable here. On iPhone, open the installed Home Screen app.');
    if(await Notification.requestPermission()!=='granted')throw Error('Permission was not granted.');
    const reg=await navigator.serviceWorker.ready;
    const publicKey=config.push||(await api('push-config')).key;
    if(!publicKey)throw Error('Reminders have not been configured.');
    const s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKey});
    save();
    if(!await sync())throw Error('Reconnect to finish setup.');
    await api('subscribe',{subscription:s.toJSON()});
    status.textContent='Enabled for this device.';
  });
  $('#test').onclick=notice(status,async()=>{
    const s=await sub();
    if(!s)throw Error('Enable reminders on this device first.');
    const response=await api('test',{endpoint:s.endpoint});
    status.textContent=response.sent?'Test accepted by the push service.':'No delivery. Wait a minute before retrying.';
  });
  $('#disable').onclick=notice(status,async()=>{await disable();status.textContent='Disabled on this device.'});
}
export function account(){
  const navLabel=$('#account-link span')||$('#account-link');
  if(user||configured)navLabel.textContent=user?'My account':'Sign in';
  if(user&&($('#dashboard')||section))importOffer();
  if(!section)return;
  const noticeArea=`<p class="account-message" role="status">${h(authMessage)}</p>`;
  if(!user){
    section.className='sign-in';
    section.innerHTML=`<div class="bit-home"></div>
      <h1>Study with Bit</h1>
      <p class="account-copy">${configured?'Sign in to keep your progress, documents and Bit’s outfits in sync across devices.':'Your progress is saved in this browser.'}</p>
      ${configured?'<div class="providers"></div>':`<a class="action" href="${sitePath('/dashboard/')}">Continue to My Study</a>`}
      ${noticeArea}
      <div class="account-links"><a href="${sitePath(configured?'/':'/settings/#history-tools')}">${configured?'Browse courses':'Back up study history'}</a>${privacy}</div>`;
    if(!configured)return;
    const status=$('.account-message',section);
    for(const provider of providers){
      const button=document.createElement('button');
      button.setAttribute('aria-label','Sign in with '+label(provider));
      button.innerHTML=`${logo(provider)}<span><span class="provider-verb">Sign in with </span>${label(provider)}</span>`;
      button.onclick=notice(status,async()=>{
        status.textContent='Connecting to '+label(provider)+'…';
        await login(provider);
      });
      $('.providers',section).append(button);
    }
    return;
  }
  const identities=[...(user.identities||[])].sort((a,b)=>(b.last_sign_in_at||'').localeCompare(a.last_sign_in_at||''));
  const provider=identities[0]?.provider||user.app_metadata?.provider;
  const name=user.user_metadata?.full_name||user.user_metadata?.name||user.user_metadata?.user_name;
  const email=h(user.email||'');
  section.className='profile';
  section.innerHTML=`<div class="account-heading"><h1>My account</h1></div>
    <div class="account-profile">
      <div><h2>${name?h(String(name)):email}</h2>${name?`<p>${email}</p>`:''}
      ${providers.includes(provider)?`<div class="signed-with">${logo(provider)} Signed in with ${label(provider)}</div>`:''}</div>
      <div class="bit-home"></div>
    </div>
    ${noticeArea}
    <div class="account-actions">
      <a class="account-row" href="${sitePath('/library/')}">${row('library','Private documents','Upload and read your PDFs')}</a>
      <button class="account-row" id="download">${row('export','Export learning data','Download a backup as JSON')}</button>
      <details id="reminder-options"><summary class="account-row">${row('bell','Study reminders')}</summary>
        <section id="push-settings" aria-label="Study reminders"></section></details>
      <details id="manage-account"><summary class="account-row">${row('manage','Manage account')}</summary>
        <div class="manage-tools"><button class="plain" id="restore-local">Review local import</button>
        <button class="plain" id="delete-account">Delete account</button></div></details>
    </div>
    <div class="account-footer">${privacy}<button id="logout">${glyph('exit')} Sign out</button></div>`;
  $('.account-heading',section).append($('.sync-line'));
  const status=$('.account-message',section);
  const options=$('#reminder-options');
  options.ontoggle=()=>{if(options.open&&!$('#push-settings form'))pushControls($('#push-settings'))};

  $('#restore-local').onclick=()=>{
    put(localKey('imported'),null);
    const target=$('#migration');
    target.hidden=true;importOffer();
    status.textContent=target.hidden?'No local study history found in this browser.':'';
    (target.hidden?status:target).scrollIntoView({block:'center'});
  };
  $('#download').onclick=notice(status,async()=>{
    status.textContent='Preparing your backup…';
    if(!await sync())throw Error('Reconnect to export all devices.');
    const a=document.createElement('a');a.download='segfault-history.json';
    const report=await api('export');
    const {data:result,error}=await client.functions.invoke('journey',{body:{account:user.id,op:'read'}});
    if(error||!result?.journal)throw Error('Cannot include your journey yet. Retry the export in a moment.');
    a.href=URL.createObjectURL(new Blob([JSON.stringify({...report,journey:result.journal})],{type:'application/json'}));
    a.click();status.textContent='Your download is ready.';setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  });
  async function leave(remove){
    if(remove&&prompt('Permanently delete your cloud records and private PDFs? Type DELETE to confirm.')!=='DELETE')return;
    const saved=await sync();
    if(!saved&&!confirm('Pending records will stay on this device for your next sign-in. Continue?'))return;
    try{await disable()}catch{await (await sub())?.unsubscribe()}
    if(remove)await api('delete',{confirm:'DELETE'});
    if(saved||remove)clearProfile();
    const {error}=await client.auth.signOut({scope:'local'});
    if(error)throw error;
    location.replace(sitePath('/account/'));
  }
  $('#logout').onclick=notice(status,()=>leave(false));
  $('#delete-account').onclick=notice(status,()=>leave(true));
}
