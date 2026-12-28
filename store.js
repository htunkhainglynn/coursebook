import { buckets,valid } from './validate.js';

import {user,guest,api} from './cloud.js';
const local='segfault:v2:local:';
const base=user?'segfault:v3:'+user.id+':':guest?'segfault:v3:public:':local;
const ram=new Map();
export function read(key){
  if(ram.has(key))return ram.get(key);
  try {return localStorage.getItem(key)} catch {return ram.get(key)}
}
export function put(key,value){
  if(guest)return;
  try{ram.delete(key);if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}
  catch{document.querySelector('#storage-warning')?.removeAttribute('hidden');ram.set(key,value);}
}
const latest=(a,b)=>!a||b.updated>a.updated||(b.updated===a.updated&&JSON.stringify(b)>JSON.stringify(a));
const initial=()=>({id:'main',updated:0,zone:'Asia/Yangon',time:'19:00',days:[0,1,2,3,4,5,6],daily:30,weekly:210,thresholds:[15,30,60],
  since:Date.now(),schedule:[],goals:{},showBit:true,motion:'full',emotional:true});
export const data=Object.fromEntries(buckets.map(b=>[b,Object.create(null)]));
const key=(b,id)=>base+b+'/'+id;
export const events=new EventTarget();
const signal=()=>events.dispatchEvent(new Event('change'));
const setting=()=>{data.settings=data.settingsRows.main};
data.settingsRows=data.settings;
const rows=b=>b==='settings'?data.settingsRows:data[b];
function apply(bucket,row,dirty=false){
  const k=key(bucket,row.id);
  const old=read(k);
  const prior=old?JSON.parse(old):null;
  rows(bucket)[row.id]=row;
  if(bucket==='settings')setting();
  put(k,JSON.stringify({row,dirty:!!(dirty&&user),base:dirty&&prior?.dirty?prior.base:prior?.row.updated}));
  if(user&&dirty)queueSync();
}
export function write(bucket,record,notify=true){
  if(user&&bucket!=='settings'&&!data.settings.updated){
    apply('settings',{...data.settings,updated:1},true);
  }
  const old=rows(bucket)[record.id];
  const row={...record,updated:Math.max(Date.now(),(old?.updated||0)+1)};
  if(!valid(bucket,row)||new TextEncoder().encode(JSON.stringify(row)).length>65536)throw Error('Check the dates, length and values of this entry.');
  apply(bucket,row,true);
  if(notify){signal();events.dispatchEvent(new Event('local-change'))}
  return row;
}
export function remove(bucket,id,notify=true){return write(bucket,{id,deleted:true},notify)}
function keys(){
  try{return [...new Set([...Object.keys(localStorage),...ram.keys()])]}catch{return [...ram.keys()]}
}
function load(){
  for (const k of keys().filter(k=>k.startsWith(base)&&k.includes('/'))){
    const bucket=k.slice(base.length).split('/')[0];
    try{const row=JSON.parse(read(k)).row;if(valid(bucket,row))rows(bucket)[row.id]=row;}catch{ /* Ignore an incomplete write. */ }
  }
}
load();
if(!data.settingsRows.main)apply('settings',initial());
setting();
const old='coursebook:v1:';
const catalog=window['studyCatalog'];
const allTasks=Object.values(catalog.tasks);
function migrate(){
  for(const t of allTasks){
    if(!data.completions[t.task]&&read(old+t.task)==='1')apply('completions',{id:t.task,at:0,updated:1,done:true,title:t.title,url:t.url});
  }
  for(const c of catalog.courses){
    const url=read(old+'resume:'+c.id);
    if(url?.startsWith(c.url+'lectures/')&&!data.resume[c.id])apply('resume',{id:c.id,url,updated:1});
  }
}
if(!guest&&!user&&!read(base+'migrated')){migrate();put(base+'migrated','1')}
export function backup(){
  return {format:'segfault-1',records:buckets.flatMap(bucket=>Object.values(rows(bucket)).map(data=>({bucket,data})))};
}
export function restore(file){
  if(file?.format!=='segfault-1'||!Array.isArray(file.records)||file.records.length>50000||
    !file.records.every(r=>r&&valid(r.bucket,r.data)&&JSON.stringify(r.data).length<65000))throw Error('This is not a valid Segfault history file.');
  if(user){mergeLocal(file.records);return}
  for(const {bucket,data:r} of file.records){
    if(bucket==='settings'){
      delete r.push;write(bucket,r,false);
    }else if(bucket!=='timers'||!data.timers.main||data.timers.main.deleted)write(bucket,r,false);
  }
  signal();
}
window.addEventListener('storage',e=>{
  if(!e.key?.startsWith(base)||!e.key.includes('/')||!e.newValue)return;
  const b=e.key.slice(base.length).split('/')[0];
  const r=JSON.parse(e.newValue).row;
  if(valid(b,r)&&latest(rows(b)[r.id],r)){rows(b)[r.id]=r;if(b==='settings')setting();signal();}
});
export const localKey=s=>base+s;

export function legacyPreview(){
  const records=[];
  for(const k of keys().filter(k=>k.startsWith(local)&&k.includes('/'))){
    const bucket=k.slice(local.length).split('/')[0];
    try{
      const row=JSON.parse(read(k)).row;
      if(valid(bucket,row))records.push({bucket,data:row});
    }catch{ /* Original keys stay intact for recovery. */ }
  }
  for(const t of allTasks)if(read(old+t.task)==='1'&&!records.some(r=>r.bucket==='completions'&&r.data.id===t.task))
    records.push({bucket:'completions',data:{id:t.task,at:0,updated:1,done:true,title:t.title,url:t.url}});
  const worn=read(local+'bit-wear');
  if(worn&&!records.some(r=>r.bucket==='outfit'))records.push({bucket:'outfit',data:{id:'main',ids:[worn],updated:1}});
  const settings=records.find(r=>r.bucket==='settings');
  if(settings){
    if(!settings.data.updated)settings.data.updated=Math.max(2,settings.data.since);
    if(read(local+'bit-muted')==='1')settings.data.muted=true;
  }
  return records;
}
export function mergeLocal(records){
  for(const r of records){
    const prev=rows(r.bucket)?.[r.data.id];
    if(!valid(r.bucket,r.data))throw Error('Invalid history record');
    if(!prev||prev.updated<r.data.updated)apply(r.bucket,r.data,true);
  }
  signal();
}
let running,delay;
export const awardsKey=base+'earned';
const status=document.getElementById('sync-status');
function report(text){
  if(status){status.parentElement.hidden=false;status.textContent=text;status.toggleAttribute('data-synced',text.startsWith('Synced'))}
}
function queueSync(){clearTimeout(delay);delay=setTimeout(sync,850)}
function pending(){
  return keys().filter(k=>k.startsWith(base)&&k.includes('/')).flatMap(k=>{
    const {row,dirty,base:revision}=JSON.parse(read(k));
    return dirty?[{bucket:k.slice(base.length).split('/')[0],data:row,base:revision}]:[];
  });
}
async function send(){
  if(!navigator.onLine)throw Error('Offline');
  report('Syncing…');
  let conflicts=0;
  do{
    const changes=pending().slice(0,80);
    const result=await api('sync',{changes});
    conflicts+=result.stale;
    const sent=new Map(changes.map(c=>[key(c.bucket,c.data.id),c.data.updated]));
    let changed=false;
    for(const {bucket,data:r} of result.records){
      if(!valid(bucket,r))throw Error('Unexpected sync record');
      const k=key(bucket,r.id);
      const before=JSON.parse(read(k)||'null');
      if(before?.dirty&&sent.get(k)!==before.row.updated)continue;
      if(before?.dirty&&r.updated<before.row.updated)throw Error('Write pending');
      if(before?.dirty||!before||before.row.updated<r.updated){
        if(!before||JSON.stringify(before.row)!==JSON.stringify(r))changed=true;
        apply(bucket,r);
      }
      sent.delete(k);
    }
    if(sent.size)throw Error('Unconfirmed changes');
    const unlocked=JSON.stringify(result.at);
    if(read(awardsKey)!==unlocked){put(awardsKey,unlocked);changed=true}
    if(changed)signal();
  }while(pending().length);
  put(localKey('last-sync'),String(Date.now()));
  report(conflicts?'Synced · newer records kept':'Synced');
  return true;
}
export async function sync(){
  if(!user)return true;
  if(!running)running=send().catch(()=>{
    report(navigator.onLine?'Sync pending · Retry':'Offline · Retry');
    return false;
  }).finally(()=>{running=null});
  return running;
}
export function clearProfile(){
  if(user)for(const k of keys().filter(k=>k.startsWith(base)))put(k,null);
}
if(user){
  status.onclick=sync;
  addEventListener('online',sync);
  addEventListener('focus',sync);
  addEventListener('storage',e=>{if(e.key===awardsKey)signal()});
  setInterval(()=>{if(!document.hidden&&navigator.onLine)sync()},90000);
  // Reuse this account's recent snapshot on study pages while checking for newer records.
  const age=Date.now()-Number(read(localKey('last-sync')));
  const recent=age>=0&&age<90000&&!!read(awardsKey);
  const refresh=sync();
  if(!recent||document.querySelector('#account,#preferences,#private-library')){
    await Promise.race([refresh,new Promise(resolve=>setTimeout(resolve,3500))]);
  }
}
