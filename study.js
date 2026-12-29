import './app.js';
import {workRewards,labMilestones,previewReward} from './rewards.js';
import {withGifts,playEvent,routineFor,journal} from './journey-store.js';
import {perform,previewUnlocked} from './performance.js';
import './bit.js';
import {rankOf,growth,milestones} from './growth.js';
import {themes} from './scenery.js';
import { activity,dayInfo,localTime,nextStudy,completionSummary } from './activity.js';
import { events,data,backup,restore,write,read,put,localKey } from './store.js';
import { sitePath } from './paths.js';
import { $,tasks,names,renderTimer,connectTimer,toggleTimer,setTimerItem,active,timerKind,clock } from './timer.js';
import { dashboard } from './dashboard.js';
import {evaluate,outfit} from './awards.js';
import {user,guest} from './cloud.js';
import {account} from './account.js';
import {library} from './library.js';
import {awardsKey} from './store.js';
import {memory} from './learning.js';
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
account();library();
if($('#account')||$('#dashboard')||$('#journey'))new ResizeObserver(()=>{
  bit.position();
  bit.positionPanel();
}).observe($('#main .inner'));
const oldWear=localKey('bit-wear');
function earned(){
  const saved=JSON.parse(read(awardsKey)||'{}');
  const awards=evaluate(stats,data,saved);
  const fresh=awards.filter(a=>a.earned&&!a.at);
  const now=Date.now();
  if(!user)for(const item of fresh){item.at=now;saved[item.id]={at:now}}
  if(fresh.length&&!user)put(awardsKey,JSON.stringify(saved));
  return awards;
}
const awards=earned();
const rewardGroups=Array.from(document.querySelectorAll('[data-assignment-rewards],[data-lab-rewards],[data-lab-goals]'),el=>({el,last:''}));
document.addEventListener('click',e=>{
  const target=/** @type {Element} */(e.target);
  const launcher=target.closest('[data-unlocked-moves]');
  if(launcher)previewUnlocked(bit,journal,launcher);
  const button=target.closest('[data-reward]');
  if(button)previewReward(bit,awards,button.getAttribute('data-reward'),button.closest('[data-track]')?.getAttribute('data-track'));
});
let unlocked=[];
function available(ids){
  return outfit(ids,new Set(awards.filter(a=>a.earned).map(a=>a.id)));
}
function dress(){
  const saved=data.outfit.main;
  const ids=saved?.ids||[read(oldWear)];
  const {size,count}=growth(awards,journal.wins);
  bit.dataset.stage=rankOf(journal.wins).id;
  bit.dataset.growth=String(count);
  bit.style.setProperty('--growth',String(size));
  bit.request();
  bit.dress(withGifts(available(ids)));
}
addEventListener('bit-outfit',dress);
function wear(id){
  const ids=available(data.outfit.main?.ids||[read(oldWear)]);
  const next=!id?[]:ids.includes(id)?ids.filter(k=>k!==id):[...ids,id];
  write('outfit',{id:'main',ids:available(next)});
  bit.react('hug');
}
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
const restoreMute=()=>bit.setMuted(data.settings.muted??(read(muteKey)==='1'));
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
  bit.say('Even CPUs need cooling! You’ve studied for '+block*50+' minutes. Take a moment to stretch and look away from the screen.',{timeout:18000,cue:'cool'});
});
events.addEventListener('timer-cue',e=>{
  const cue=/** @type {CustomEvent} */(e).detail;
  if(cue==='reset')put(stretchKey,null);
  bit.speak(cue==='save'&&(flash==='weekly'||flash==='daily')?'goal':cue);
});
const placement=localKey('bit-position');
const restoreBit=()=>bit.restorePin($('#journey')?null:read(placement));
bit.addEventListener('bit-placement',e=>put(placement,e.detail));
addEventListener('pageshow',e=>{if(e.persisted){restoreBit();restoreMute()}});
addEventListener('storage',e=>{if(e.key===placement)restoreBit()});
restoreBit();
function bits(){
  bit.hidden=!data.settings.showBit;
  if(bit.hidden)bit.stopAudio();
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
let newDaily=false;
function render(){
  const before=stats;
  stats=activity(data);
  // Keep an open collection in sync with incoming records and confirmed award dates.
  const previousAwards=awards.splice(0,awards.length,...earned());
  unlocked=awards.filter((a,i)=>a.earned&&!previousAwards[i].earned);
  for(const group of rewardGroups){
    const lab=group.el.getAttribute('data-lab-rewards');
    const html=group.el.hasAttribute('data-lab-goals')?labMilestones(awards):
      workRewards(lab||group.el.getAttribute('data-assignment-rewards'),awards,lab?'labs':'assignments');
    if(group.last!==html){
      const open=group.el.querySelector('details[open]');
      group.el.innerHTML=html;group.last=html;
      if(open)group.el.querySelector('details').open=true;
    }
  }
  bit.bond=stats.activeDays;
  dress();restoreMute();
  if(recall)recall.hidden=!data.completions[target.task]?.done;
  if($('#dashboard')){
    dashboard($('#dashboard'),stats);
    $('.bit-return').onclick=bit.returnHome;
    studyShelf($('#study-shelf'),stats,nextStudy(data,stats.plans,tasks));
  }
  bits();renderTimer();
  newDaily=stats.dailyMet&&!before.dailyMet;
  if(stats.weeklyMet&&!before.weeklyMet)react('weekly');
  else if(stats.dailyMet&&!before.dailyMet)react('daily');
}
events.addEventListener('change',render);
events.addEventListener('local-change',()=>{
  const fresh=unlocked,daily=newDaily;
  queueMicrotask(()=>{
    if(!bit.win?.open&&!$('dialog[open]')&&!bit.hidden&&!bit.playingVideo){
      if(fresh.length)playEvent(bit,'award',awards);
      else if(daily)playEvent(bit,'daily',awards);
    }
    if(!fresh.length||bit.hidden||bit.win?.open||document.hidden||$('dialog[open]'))return;
    const big=fresh.find(a=>milestones[a.id]);
    bit.react('lecture',2200);
    bit.say(big?milestones[big.id]+'! I grew a little. You earned '+big.wear+'!':fresh[0].name+' · '+fresh[0].description+'. You earned '+fresh[0].wear+'!',{
      label:'See rewards',run:()=>wardrobe(awards,bit,wear),timeout:11000
    });
  });
});
const cheers={
  lecture:[
    ['victory-another','Another lecture down! Look at you go!'],
    ['victory-spark','That just clicked! I saw the spark!'],
    ['victory-upgrade','Brain upgrade complete! Dance break!'],
    ['victory-earned','You earned this little victory dance!'],
    ['proud','One step closer. I’m proud of you!'],
    ['lecture', 'Lecture complete! Tiny high five!'],
    ['ideas', 'That idea you just met? You’ll start spotting it everywhere.'],
    ['hop', 'I’m doing two happy hops. One for showing up, one for sticking with it.'],
    ['teach', 'Quick, teach me your favorite part in one sentence!'],
    ['machine', 'A little more of the machine makes sense now. Look at you go!'],
    ['click', 'One idea at a time. That’s how the tricky stuff starts to click.'],
    ['cheer', 'Look at you go! I’m so proud of you!']
  ],
  labs:[
    ['victory-built','Lab complete! You built that!'],
    ['victory-history','Woohoo! That lab is history!'],
    ['victory-highfive','You did it! High five with both hands!'],
    ['victory-noises','You made it work! Happy robot noises!'],
    ['fault','Somewhere, a segmentation fault just lost a battle!'],
    ['lab', 'Lab complete! I brought the confetti!'],
    ['build', 'That’s an idea you can build with now. Both my hands are cheering!'],
    ['spin', 'My victory spin is for every little thing you figured out along the way.'],
    ['stretch', 'Give those hardworking fingers a stretch. They earned it!'],
    ['favorite', 'You took an idea off the page and made it work. That’s my favorite part.'],
    ['sparkles', 'I’m so proud I almost dropped my sparkles. Save this win for a tricky day.'],
  ]
};
// Draw without replacement, including across page loads and the end of a round.
function drawCelebration(name,choices){
  const key=localKey('party-'+name);
  const [last,...remaining]=(read(key)||'').split('|');
  const pool=choices.filter(id=>remaining.includes(id)&&id!==last);
  if(!pool.length)pool.push(...choices);
  const options=pool.filter(id=>id!==last);
  const next=options[Math.floor(Math.random()*options.length)];
  put(key,[next,...pool.filter(id=>id!==next)].join('|'));
  return next;
}
function cheer(item,earnedNow,performed=false){
  const milestone=earnedNow.find(a=>milestones[a.id]);
  const lines=cheers[item.kind];
  const cue=drawCelebration('voice-'+item.kind,lines.map(([id])=>id));
  const [,quote]=lines.find(([id])=>id===cue);
  const routine=sound=>({
    theme:drawCelebration('theme',themes),
    music:sound&&drawCelebration('music',['sparkle','bounce','island']),
    groove:drawCelebration('groove',['dance','shuffle','disco']),
    trick:drawCelebration('trick',['scorpion','flip','spin','dab']),
    exclamation:drawCelebration('flight',['whee','victory-yippee','victory-wedidit','victory-tada','victory-boops'])
  });
  const summary=completionSummary(item,tasks,data.completions,stats.days[stats.today]?.completions||[]);
  bit.celebrate({
    item,course:names[item.course],cue,quote,routine,performed,...summary,
    milestone:milestones[milestone?.id],
    reward:earnedNow.map(a=>a.name+' · '+a.wear).join(' + '),
    equip:()=>wardrobe(awards,bit,wear),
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
  const complete=window['courseTasks'][t.course].every(k=>data.completions[t.course+':'+k]?.done);
  if(complete)react('graduation');
  else if(t.kind==='lecture')react('completed');
  else if(t.kind==='labs')react('lab-completed');
  if(bit.hidden)return;
  const result=t.kind==='lecture'||t.kind==='labs';
  const kind=t.kind==='papers'?'readings':t.kind;
  const preset=routineFor([complete&&'course',unlocked.length&&'award',newDaily&&'daily',kind,'default'].filter(Boolean),awards);
  const earnedNow=unlocked;
  if(preset&&bit.moving)perform(bit,preset,preset.name,()=>{if(result)cheer(t,earnedNow,true)});
  else if(result)cheer(t,earnedNow);
});
function videoNote(st){
  const note=$('#video-note');
  if(!note||!target)return;
  const saved=data.positions[target.task];
  const info={playing:'Playing on YouTube.',lecture:'Tracking elapsed viewing time.',other:'Another study timer or player is active. No extra time is counted.',buffering:'Buffering · Tracking paused.',ready:'Ready to track playback.',paused:'Tracking paused. Use the manual timer when watching outside this page.'};
  const covered=saved?.coverage?.reduce((v,[a,b])=>v+b-a,0)||0;
  note.textContent=(info[st]||'Use the manual timer when watching outside this page.')+(saved?(' Last position '+clock(saved.position*1000)+' · '+clock(covered*1000)+' covered of '+clock(saved.duration*1000)+'.'):'');
}
events.addEventListener('video',e=>{
  const st=/** @type {CustomEvent} */(e).detail;
  playing=st==='lecture';
  bit.playingVideo=playing||st==='playing'||st==='other'||st==='buffering';
  if(bit.playingVideo)bit.stopAudio();
  bits();videoNote(st);
});
render();
if($('#dashboard')){
  const navigation=/** @type {PerformanceNavigationTiming} */(performance.getEntriesByType('navigation')[0]);
  if(navigation?.type==='reload'&&history.state?.offset&&!scrollY)scrollTo(0,history.state.offset);
  addEventListener('pagehide',()=>history.replaceState({...history.state,offset:scrollY},''));
}
function greet(){
  if(bit.hidden||!bit.panel.hidden)return;
  if($('#account')||$('#journey')||$('#knowledge')||guest){bit.react('wave');return}
  const notice=new URLSearchParams(location.search).get('bit');
  if(notice){
    bit.react(notice==='award'?'lecture':'wave',2300);
    bit.say(notice==='weekly'?'Your weekly retrospective is ready.':'Welcome back! Ready to study?',{timeout:7000});
    history.replaceState(null,'',location.pathname);
    return;
  }
  const key=localKey('greeted');
  try{
    if(sessionStorage.getItem(key))return;
    sessionStorage.setItem(key,'1');
  }catch{
    if(previous&&Date.now()-previous<1800000)return;
  }
  const next=nextStudy(data,stats.plans,tasks);
  bit.react('wave');
  // My study already presents this recommendation. Leave the primary action unobstructed.
  if($('#dashboard')){
    const away=previous&&Date.now()-previous>259200000;
    bit.speak(!next?'complete':away?'back':previous?'welcome':'hello');
    return;
  }
  if(!next){
    bit.say('You’re back! Every box is checked. Which favorite should we revisit?',{
      cue:'complete',label:'Browse courses',run:()=>location.assign(sitePath('/')),timeout:12000
    });
    return;
  }
  const away=previous&&Date.now()-previous>259200000;
  const late=new Date().getHours()>=23||new Date().getHours()<5;
  const special=away?['back','You’re back! I saved your spot!']:previous&&late?['late','The bugs will still be there tomorrow. Promise!']:null;
  if(away)bit.react('hug',3000);
  const hello=special?special[1]:previous?'Welcome back! Let’s pick up here.':'Hi, I’m Bit! Let’s study together!';
  const url=sitePath(next.url);
  const here=location.pathname+location.hash===url;
  const number=next.task?.split(':lecture-')[1];
  const lesson=number?'Lecture '+number:next.kind==='labs'?'Lab':'';
  bit.say(hello,{
    cue:special?special[0]:previous?'welcome':'hello',context:memory(stats),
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
    const next={...data.settings,...changes,muted};
    if(data.settings.daily!==changes.daily){
      const old=data.settings.goalHistory||[{day:'1900-01-01',minutes:data.settings.daily}];
      next.goalHistory=[...old.filter(r=>r.day<stats.today),{day:stats.today,minutes:changes.daily}];
    }
    delete next.push;
    write('settings',next);
    put(muteKey,muted?'1':null);
    bit.setMuted(muted);
  };
  preferences($('#preferences'),{settings:data.settings,save,muted:bit.muted});
  $('#history-tools').innerHTML=`<p class="study-caption">${user?'This account syncs learning records across devices.':'Progress stays in this browser. Export a copy to move it to another device.'}</p>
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

if($('#knowledge')){
  const {knowledgeMap}=await import('./knowledge.js');
  knowledgeMap($('#knowledge'),bit,awards);
}
if($('#journey')){
  const {room}=await import('./journey.js');
  room($('#journey'),bit,awards,wear);
}
