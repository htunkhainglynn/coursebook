import './app.js';
import './bit.js';
import { activity,dayInfo,localTime } from './activity.js';
import { events,data,backup,restore,write,read,put,localKey } from './store.js';
import { $,tasks,renderTimer,setTimerItem,active,timerKind,clock } from './timer.js';
import { dashboard } from './dashboard.js';
import { preferences } from './preferences.js';

if('serviceWorker' in navigator)navigator.serviceWorker.register(new URL('./sw.js',import.meta.url),{updateViaCache:'none'}).catch(()=>{
  $('#offline-note').hidden=false;$('#offline-note').textContent='Offline pages need a browser with service worker support.';
});
function checkNetwork(){$('#offline-note').hidden=navigator.onLine}
checkNetwork();addEventListener('offline',checkNetwork);addEventListener('online',checkNetwork);
const {course,lecture}=document.body.dataset;
let target=tasks[course+':lecture-'+lecture];
if(!target&&$('#timer'))target=tasks[$('[data-time]')?.dataset.time];
setTimerItem(target);
let stats=activity(data),playing=false,flash='',expiry;
function mood(){
  if(flash)return flash;
  if(active())return active().started?timerKind(active()):'break';
  if(playing)return 'lecture';
  if(target)return timerKind(target);
  const now=localTime(Date.now(),data.settings.zone);
  if(stats.weeklyMet)return 'weekly';
  if(stats.dailyMet)return 'daily';
  if(!dayInfo(stats,stats.today).scheduled||now<'06:00'||now>'22:00')return 'sleeping';
  return !stats.todayMs&&now<data.settings.time?'waiting':'idle';
}
const bit=$('study-bit');
const placement=localKey('bit-position');
const restoreBit=()=>bit.restorePin(read(placement));
bit.addEventListener('bit-placement',e=>put(placement,e.detail));
addEventListener('pageshow',e=>{if(e.persisted)restoreBit()});
addEventListener('storage',e=>{if(e.key===placement)restoreBit()});
restoreBit();
function bits(){
  bit.hidden=!data.settings.showBit;
  bit.position();
  bit.setAttribute('motion',data.settings.flight===false?'off':data.settings.motion||'full');
  bit.setAttribute('state',mood());
}
function react(st){
  clearTimeout(expiry);flash=st;bits();
  expiry=setTimeout(()=>{flash='';bits()},6500);
}
const previous=Number(read(localKey('visit'))||0);
put(localKey('visit'),String(Date.now()));
function render(){
  const before=stats;
  stats=activity(data);
  if($('#dashboard'))dashboard($('#dashboard'),stats);
  renderTimer();bits();
  if(stats.weeklyMet&&!before.weeklyMet)react('weekly');
  else if(stats.dailyMet&&!before.dailyMet)react('daily');
}
events.addEventListener('change',render);
events.addEventListener('finish',e=>{
  const t=/** @type {CustomEvent} */(e).detail;
  if(window['courseTasks'][t.course].every(k=>data.completions[t.course+':'+k]?.done))react('graduation');
  else if(t.kind==='lecture')react('completed');
  else if(t.kind==='labs')react('lab-completed');
  if(t.kind==='lecture'||t.kind==='labs')bit.celebrate(t.kind);
});
function videoNote(st){
  const note=$('#video-note');
  if(!note||!target)return;
  const saved=data.positions[target.task];
  const info={lecture:'Tracking elapsed viewing time.',other:'Another study timer or player is active. No extra time is counted.',buffering:'Buffering · Tracking paused.',ready:'Ready to track playback.',paused:'Tracking paused. Use the manual timer for CMU or external viewing.'};
  const covered=saved?.coverage?.reduce((v,[a,b])=>v+b-a,0)||0;
  note.textContent=(info[st]||'Use the manual timer for CMU or external viewing.')+(saved?(' Last position '+clock(saved.position*1000)+' · '+clock(covered*1000)+' covered of '+clock(saved.duration*1000)+'.'):'');
}
events.addEventListener('video',e=>{const st=/** @type {CustomEvent} */(e).detail;playing=st==='lecture';bits();videoNote(st)});
render();
if(previous&&Date.now()-previous>1800000)react('returning');
if($('.player'))import('./player.js');
if($('#dashboard')){
  setInterval(()=>{if(!document.hidden){const fresh=activity(data);if(fresh.today!==stats.today||fresh.plans.some((p,i)=>p.status!==stats.plans[i]?.status))render();else bits()}},60000);
}
if($('#preferences')){
  const save=changes=>{
    const next={...data.settings,...changes};
    delete next.push;
    write('settings',next);
  };
  preferences($('#preferences'),{settings:data.settings,save});
  $('#history-tools').innerHTML=`<p class="study-caption">Progress stays in this browser. Export a copy to move it to another device.</p>
    <div class="tools"><button class="plain" id="export">Export history</button><label class="plain">Restore history <input type="file" id="import" accept="application/json"></label></div><p role="status" id="restore-status"></p>`;
  $('#export').onclick=()=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(backup())],{type:'application/json'}));a.download='segfault-'+stats.today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  };
  $('#import').onchange=async e=>{
    const file=e.target.files[0];
    try{
      if(!file||file.size>25000000)throw Error('Select a history backup up to 25 MB.');
      if(confirm('Restore this backup? Matching entries and preferences will be replaced.')){
        restore(JSON.parse(await file.text()));location.reload();
      }
    }catch(e){$('#restore-status').textContent=e.message}
  };
}
