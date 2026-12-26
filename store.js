import { buckets,valid } from './validate.js';

const base='segfault:v2:local:';
const ram=new Map();
export function read(key){
  try {return localStorage.getItem(key)} catch {return ram.get(key)}
}
export function put(key,value){
  try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}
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
function apply(bucket,row){
  rows(bucket)[row.id]=row;
  if(bucket==='settings')setting();
  put(key(bucket,row.id),JSON.stringify({row}));
}
export function write(bucket,record,notify=true){
  const old=rows(bucket)[record.id];
  const row={...record,updated:Math.max(Date.now(),(old?.updated||0)+1)};
  if(!valid(bucket,row)||new TextEncoder().encode(JSON.stringify(row)).length>65536)throw Error('Check the dates, length and values of this entry.');
  apply(bucket,row);
  if(notify)signal();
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
if(!read(base+'migrated')){migrate();put(base+'migrated','1')}
export function backup(){
  return {format:'segfault-1',records:buckets.flatMap(bucket=>Object.values(rows(bucket)).map(data=>({bucket,data})))};
}
export function restore(file){
  if(file?.format!=='segfault-1'||!Array.isArray(file.records)||file.records.length>50000||
    !file.records.every(r=>r&&valid(r.bucket,r.data)&&JSON.stringify(r.data).length<65000))throw Error('This is not a valid Segfault history file.');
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
