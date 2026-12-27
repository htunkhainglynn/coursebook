import {api,client,config,configured,user,login,authMessage} from './cloud.js';
import {data,read,put,localKey,sync,legacyPreview,mergeLocal,clearProfile,write} from './store.js';
import {sitePath} from './paths.js';
import {defaults} from './reminders.js';
import {$,h} from './timer.js';

const section=$('#account'),providers=['google','github'];
const label=p=>p==='google'?'Google':'GitHub';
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
  el.innerHTML=`<h2>Study reminders</h2><p>One scheduled message per study day. Choose the categories you want.</p>
  <form class="remind-form">
    <label>Time <input name="time" required type="time" value="${h(data.settings.time)}"></label>
    <label>Time zone <select name="zone"></select></label>
    <div>${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((n,i)=>`<label><input type="checkbox" name="days" value="${i}" ${data.settings.days.includes(i)?'checked':''}> ${n}</label>`).join(' ')}</div>
    <label>Quiet from <input type="time" required name="start" value="${prefs.start}"></label>
    <label>Until <input type="time" required name="end" value="${prefs.end}"></label>
    ${Object.entries(labels).map(([k,label])=>`<label><input name="${k}" type="checkbox" ${prefs[k]?'checked':''}> ${label}</label>`).join('')}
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
  if(user){
    $('#account-link').textContent='My account';
    if($('#dashboard')||section)importOffer();
  }else if(configured)$('#account-link').textContent='Sign in';
  if(!section)return;
  section.innerHTML=`<p class="kicker">Coursebook · Segfault</p><h1>${user?'Your account':'Study with Bit'}</h1>
    <div class="bit-home"></div><p>${user?h(user.email):configured?'Keep your learning history, documents and Bit’s wardrobe together across devices.':'This edition saves your progress on this device. Cloud sign-in is awaiting setup.'}</p>
    <div class="providers"></div><p role="status">${h(authMessage)}</p>
    <a class="study-caption" href="${sitePath('/privacy/')}"><u>Privacy and your data</u></a>`;
  if(!configured){
    section.insertAdjacentHTML('beforeend',`<p><a class="action" href="${sitePath('/dashboard/')}">Continue to My Study</a></p><a class="plain" href="${sitePath('/settings/#history-tools')}">Back up study history</a>`);
    return;
  }
  const status=$('[role=status]',section);
  for(const provider of providers){
    if(user?.identities?.some(i=>i.provider===provider))continue;
    const button=document.createElement('button');
    button.className='action';
    button.textContent=(user?'Link ':'Sign in with ')+label(provider);
    button.onclick=notice(status,()=>login(provider,!!user));
    $('.providers',section).append(button);
  }
  if(!user){
    section.insertAdjacentHTML('beforeend','<p class="study-caption">Already studying here? Use your original provider, then link a second one in your account.</p>');
    return;
  }
  section.insertAdjacentHTML('beforeend',`<div class="tools"><a class="action" href="${sitePath('/library/')}">Private documents</a>
    <button class="plain" id="logout">Sign out</button><button class="plain" id="download">Export learning data</button></div>
    <section id="push-settings"></section><details><summary>Manage account</summary>
    <button class="plain" id="restore-local">Review local import</button>
    <button class="plain" id="delete-account">Delete account</button></details>`);
  pushControls($('#push-settings'));
  $('#restore-local').onclick=()=>{put(localKey('imported'),null);importOffer();window.scrollTo(0,0)};
  $('#download').onclick=notice(status,async()=>{
    if(!await sync())throw Error('Reconnect to export all devices.');
    const a=document.createElement('a');a.download='segfault-history.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify(await api('export'))],{type:'application/json'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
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
