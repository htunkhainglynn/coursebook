import './app.js';
import './bit.js';
import { activity,dayInfo,localTime,nextStudy,completionSummary } from './activity.js';
import { events,data,backup,restore,write,read,put,localKey } from './store.js';
import { sitePath } from './paths.js';
import { $,tasks,names,renderTimer,connectTimer,toggleTimer,setTimerItem,active,timerKind,clock } from './timer.js';
import { dashboard } from './dashboard.js';
import { achievements,memory } from './learning.js';
import { quickRecall,studyShelf,wardrobe } from './practice.js';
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
const outfit=localKey('bit-wear');
let awards=achievements(stats,data.completions,window['courseTasks']);
let unlocked=[];
function dress(){
  const choice=read(outfit);
  bit.dataset.wear=awards.some(a=>a.earned&&a.id===choice)?choice:'';
  bit.request();
}
function wear(id){
  put(outfit,id||null);
  dress();
  bit.react('hug');
}
addEventListener('storage',e=>{if(e.key===outfit)dress()});
let recall;
if(target?.kind==='lecture'&&$('.lecture-tools')){
  recall=document.createElement('button');
  recall.className='plain quick-recall';
  recall.textContent='Quick recall';
  recall.onclick=()=>quickRecall(target);
  $('.lecture-tools .mark').after(recall);
}
connectTimer(bit);
const muteKey=localKey('bit-muted');
const restoreMute=()=>bit.setMuted(read(muteKey)==='1');
restoreMute();
addEventListener('storage',e=>{if(e.key===muteKey)restoreMute()});
const stretchKey=localKey('last-stretch');
events.addEventListener('stretch',e=>{
  const {session,block}=/** @type {CustomEvent} */(e).detail;
  const key=session+':'+block;
  if(document.hidden||bit.hidden||bit.drag||bit.launch||!bit.panel.hidden||$('dialog[open],.nav-open')||read(stretchKey)===key)return;
  put(stretchKey,key);
  bit.activity();
  bit.react('wake');
  bit.say('You’ve studied for '+block*50+' minutes. Take a moment to stretch and look away from the screen.',{timeout:18000});
});
events.addEventListener('timer-cue',e=>{
  const cue=/** @type {CustomEvent} */(e).detail;
  if(cue==='reset')put(stretchKey,null);
  bit.speak(cue==='save'&&(flash==='weekly'||flash==='daily')?'goal':cue);
});
const placement=localKey('bit-position');
const restoreBit=()=>bit.restorePin(read(placement));
bit.addEventListener('bit-placement',e=>put(placement,e.detail));
addEventListener('pageshow',e=>{if(e.persisted){restoreBit();restoreMute()}});
addEventListener('storage',e=>{if(e.key===placement)restoreBit()});
restoreBit();
function bits(){
  bit.hidden=!data.settings.showBit;
  if(bit.hidden)bit.stopSpeech();
  const studying=!!active()?.started;
  if(studying&&!bit.hasAttribute('data-studying'))bit.activity();
  bit.toggleAttribute('data-studying',studying);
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
  const previousAwards=awards;
  awards=achievements(stats,data.completions,window['courseTasks']);
  unlocked=awards.filter((a,i)=>a.earned&&!previousAwards[i].earned);
  dress();
  if(recall)recall.hidden=!data.completions[target.task]?.done;
  if($('#dashboard')){
    dashboard($('#dashboard'),stats);
    studyShelf($('#study-shelf'),stats,nextStudy(data,stats.plans,tasks),awards,bit,wear);
  }
  bits();renderTimer();
  if(stats.weeklyMet&&!before.weeklyMet)react('weekly');
  else if(stats.dailyMet&&!before.dailyMet)react('daily');
}
events.addEventListener('change',render);
const cheers={
  lecture:[
    ['lecture', 'Lecture complete! Tiny high five!'],
    ['ideas', 'That idea you just met? You’ll start spotting it everywhere.'],
    ['hop', 'I’m doing two happy hops. One for showing up, one for sticking with it.'],
    ['teach', 'Quick, teach me your favorite part in one sentence!'],
    ['machine', 'A little more of the machine makes sense now. Look at you go!'],
    ['click', 'One idea at a time. That’s how the tricky stuff starts to click.'],
    ['cheer', 'Look at you go! I’m so proud of you!']
  ],
  labs:[
    ['lab', 'Lab complete! I brought the confetti!'],
    ['build', 'That’s an idea you can build with now. Both my hands are cheering!'],
    ['spin', 'My victory spin is for every little thing you figured out along the way.'],
    ['stretch', 'Give those hardworking fingers a stretch. They earned it!'],
    ['favorite', 'You took an idea off the page and made it work. That’s my favorite part.'],
    ['sparkles', 'I’m so proud I almost dropped my sparkles. Save this win for a tricky day.'],
    ['cheer', 'Look at you go! I’m so proud of you!']
  ]
};
function cheer(item){
  const key=localKey('cheer-'+item.kind);
  const lines=cheers[item.kind];
  const index=Number(read(key))||0;
  put(key,String((index+1)%lines.length));
  const [cue,quote]=lines[index]||lines[0];
  const summary=completionSummary(item,tasks,data.completions,stats.days[stats.today]?.completions||[]);
  bit.celebrate({
    item,course:names[item.course],cue,quote,...summary,
    reward:unlocked.map(a=>a.name+' · '+a.wear).join(' + '),
    recall:()=>quickRecall(item),
    advance:()=>location.assign(sitePath(summary.next?.url||'/dashboard/')),
    rest:()=>{
      const running=!!active()?.started;
      if(running)toggleTimer(false);
      events.dispatchEvent(new Event('rest'));
      return running&&!active()?.started;
    }
  });
}
events.addEventListener('finish',e=>{
  const t=/** @type {CustomEvent} */(e).detail;
  if(window['courseTasks'][t.course].every(k=>data.completions[t.course+':'+k]?.done))react('graduation');
  else if(t.kind==='lecture')react('completed');
  else if(t.kind==='labs')react('lab-completed');
  if(bit.hidden)return;
  if(t.kind==='lecture'||t.kind==='labs')cheer(t);
  else if(unlocked.length&&!document.hidden&&!$('dialog[open]')){
    bit.say('Unlocked · '+unlocked.map(a=>a.name).join(' + '),{
      label:'See rewards',run:()=>wardrobe(awards,bit,wear),timeout:10000
    });
  }
});
function videoNote(st){
  const note=$('#video-note');
  if(!note||!target)return;
  const saved=data.positions[target.task];
  const info={lecture:'Tracking elapsed viewing time.',other:'Another study timer or player is active. No extra time is counted.',buffering:'Buffering · Tracking paused.',ready:'Ready to track playback.',paused:'Tracking paused. Use the manual timer for CMU or external viewing.'};
  const covered=saved?.coverage?.reduce((v,[a,b])=>v+b-a,0)||0;
  note.textContent=(info[st]||'Use the manual timer for CMU or external viewing.')+(saved?(' Last position '+clock(saved.position*1000)+' · '+clock(covered*1000)+' covered of '+clock(saved.duration*1000)+'.'):'');
}
events.addEventListener('video',e=>{
  const st=/** @type {CustomEvent} */(e).detail;
  playing=st==='lecture';
  bit.playingVideo=playing||st==='other'||st==='buffering';
  if(bit.playingVideo)bit.stopSpeech();
  bits();videoNote(st);
});
render();
function greet(){
  if(bit.hidden||!bit.panel.hidden)return;
  const key=localKey('greeted');
  try{
    if(sessionStorage.getItem(key))return;
    sessionStorage.setItem(key,'1');
  }catch{
    if(previous&&Date.now()-previous<1800000)return;
  }
  const next=nextStudy(data,stats.plans,tasks);
  bit.react('wave');
  if(!next){
    bit.say('You’re back! Every box is checked. Which favorite should we revisit?',{
      cue:'complete',label:'Browse courses',run:()=>location.assign(sitePath('/')),timeout:12000
    });
    return;
  }
  const hello=previous?'Welcome back! Let’s pick up here.':'Hi, I’m Bit! Let’s study together!';
  const url=sitePath(next.url);
  const here=location.pathname+location.hash===url;
  const number=next.task?.split(':lecture-')[1];
  const lesson=number?'Lecture '+number:next.kind==='labs'?'Lab':'';
  bit.say(hello,{
    cue:previous?'welcome':'hello',context:memory(stats),
    course:[names[next.course],lesson].filter(Boolean).join(' · '),title:next.title,
    label:here?'Got it':next.kind==='lecture'?'Open lecture':next.kind==='labs'?'Open lab':'Open study item',
    run:()=>{if(!here)location.assign(url)},timeout:12000
  });
}
if(document.hidden)document.addEventListener('visibilitychange',greet,{once:true});
else greet();
if($('.player'))import('./player.js');
if($('#dashboard')){
  setInterval(()=>{if(!document.hidden){const fresh=activity(data);if(fresh.today!==stats.today||fresh.plans.some((p,i)=>p.status!==stats.plans[i]?.status))render();else bits()}},60000);
}
if($('#preferences')){
  const save=(changes,muted)=>{
    const next={...data.settings,...changes};
    delete next.push;
    write('settings',next);
    put(muteKey,muted?'1':null);
    bit.setMuted(muted);
  };
  preferences($('#preferences'),{settings:data.settings,save,muted:bit.muted});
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
