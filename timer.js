import { data,write,remove,events } from './store.js';
import { dayKey,localTime,localStamp } from './activity.js';
import { kinds } from './validate.js';
export const {courses,tasks}=window['studyCatalog'];
export const names=Object.fromEntries(courses.map(c=>[c.id,c.name]));
export const h=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
/** @param {string} sel @param {ParentNode} [root] @returns {any} */
export const $=(sel,root=document)=>root.querySelector(sel);
export const sum=spans=>spans.reduce((n,[a,b])=>n+b-a,0);
export const minutes=ms=>ms>=3600000?Math.floor(ms/3600000)+'h '+Math.floor(ms%3600000/60000)+'m':ms>0&&ms<60000?Math.floor(ms/1000)+'s':Math.floor(ms/60000)+' min';
export const clock=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(x=>String(x).padStart(2,'0')).join(':');
export const active=()=>data.timers.main?.deleted?null:data.timers.main;
export const timeLabel=ms=>dayKey(ms,data.settings.zone)+' · '+localTime(ms,data.settings.zone);
export const stamp=ms=>{
  const seconds=new Intl.DateTimeFormat('en-US',{second:'numeric',timeZone:data.settings.zone}).format(ms);
  return timeLabel(ms).replace(' · ','T')+':'+seconds.padStart(2,'0');
};
const parse=value=>localStamp(.../** @type {[string,string]} */(value.split('T')),data.settings.zone);
const option=(key,name,selected)=>`<option value="${h(key)}" ${key===selected?'selected':''}>${h(name)}</option>`;
const fallback=course=>({course,title:'Independent study',url:courses.find(c=>c.id===course)?.url||'/dashboard/',kind:'independent',task:''});
const dialog=document.createElement('dialog');
dialog.className='study-modal';dialog.setAttribute('aria-labelledby','study-title');
document.body.append(dialog);
function modal(title,body,label,save,extra=''){
  dialog.innerHTML=`<form class="study-form"><div class="study-heading"><h2 id="study-title">${h(title)}</h2><button type="button" class="plain" data-close-modal>Cancel</button></div>${body}
    <p class="study-error" role="alert"></p><div class="tools"><button type="submit" class="action">${label}</button>${extra}</div></form>`;
  const form=$('form',dialog);
  $('[data-close-modal]',form).onclick=()=>dialog.close();
  form.onsubmit=e=>{
    e.preventDefault();
    try{save(form);dialog.close()}catch(e){$('.study-error',form).textContent=e.message;}
  };
  dialog.showModal();return form;
}
function chooser(item,locked=false){
  return `<div class="choose-grid"><label>Course<select name="course">${courses.map(c=>option(c.id,c.name,item.course)).join('')}</select></label>
    <label>Activity<select name="kind" ${locked?'disabled':''}>${Object.entries(kinds).map(([key,name])=>option(key,name,item.kind)).join('')}</select></label></div>
    <label>Study item<select name="task"></select></label><label>Session title<input maxlength="250" name="title" required value="${h(item.title)}"></label>`;
}
function selectTask(form,initial,required=false){
  const fields=form.elements;
  const {course,kind,task}=fields;
  const title=fields.namedItem('title');
  function options(){
    const list=Object.values(tasks).filter(t=>t.course===course.value&&t.kind===kind.value);
    task.innerHTML=(required?'':option('','Other course work',''))+list.map(t=>option(t.task,t.title,initial.task)).join('');
    if(initial.doc&&initial.course===course.value&&initial.kind===kind.value&&!list.some(t=>t.task===initial.task)){
      task.add(new Option(initial.title,initial.task,true,true));
    }
    task.required=required;
    title.value=tasks[task.value]?.title||kinds[kind.value];
  }
  options();title.value=initial.title||title.value;
  course.onchange=kind.onchange=options;
  task.onchange=()=>{title.value=tasks[task.value]?.title||kinds[kind.value]};
  if(required){title.parentElement.hidden=true;title.required=false;}
}
function chosen(form,source){
  const fields=form.elements;
  const task=fields.task.value;
  const match=(source.doc&&source.task===task&&source.course===fields.course.value);
  const t=match?source:(tasks[task]||fallback(fields.course.value));
  return {course:fields.course.value,kind:fields.kind.value,title:fields.namedItem('title').value.trim()||t.title,task,url:t.url,...(match?{doc:source.doc}:{})};
}
const cue=name=>events.dispatchEvent(new CustomEvent('timer-cue',{detail:name}));
function publish(t){
  const current=active();
  if(current)throw Error('Finish or discard the current timer first.');
  write('timers',{...t,id:'main',sessionId:crypto.randomUUID(),started:Date.now(),spans:[]});
  cue('start');
}
function closeTimer(t){
  const spans=t.spans.map(s=>[...s]);
  if(t.started&&Date.now()>t.started)spans.push([t.started,Date.now()]);
  return spans;
}
export function toggleTimer(announce=true){
  const t=active();
  if(!t)return;
  write('timers',{...t,spans:closeTimer(t),started:t.started?0:Date.now()});
  if(announce)cue(t.started?'pause':'resume');
}
function resetTimer(){
  const t=active();
  if(!t||!confirm('Reset this timer to zero? Only the unsaved time on this timer will be lost.'))return;
  write('timers',{...t,started:t.started?Date.now():0,spans:[]});
  cue('reset');
}
function finish(t){
  const spans=closeTimer(t);
  if(!spans.length){remove('timers','main');return}
  if(sum(spans)>=6*3600000||t.started>Date.now()){
    write('timers',{...t,started:0,spans});
    editor('review',active());return;
  }
  write('sessions',{...t,id:t.sessionId,spans,started:0,source:'timer'},false);
  remove('timers','main');
  cue('save');
}
export function planEditor(plan=null,item=null){
  const settings=data.settings;
  const t=plan||item||Object.values(tasks).find(t=>t.kind==='lecture'&&!data.completions[t.task]?.done)||Object.values(tasks)[0];
  const today=dayKey(Date.now(),settings.zone);
  const preferred=localStamp(today,settings.time,settings.zone);
  const start=plan?.start||(preferred>Date.now()?preferred:Date.now()+60000);
  const form=modal(plan?'Edit plan':'Plan a lecture',chooser({...t,kind:'lecture'},true)+
    `<label>Start · ${h(settings.zone)}<input type="datetime-local" name="start" value="${stamp(start).slice(0,16)}" required></label>
    <label>Study window in minutes<input type="number" name="lengthMin" min="1" max="1440" value="${plan?Math.round((plan.end-plan.start)/60000):settings.daily}" required></label>
    <p>A minute on this lecture during the window or a matching completion counts. You can reschedule any time.</p>`,'Save plan',f=>{
      const start=parse(f.elements.start.value);
      const task=tasks[f.elements.task.value];
      if(!plan&&start<Date.now()-60000)throw Error('Choose a future time.');
      write('plans',{...task,id:plan?.id||crypto.randomUUID(),start,end:start+60000*f.elements.lengthMin.value});
    },plan?'<button type="button" class="plain" data-delete>Delete plan</button>':'');
  selectTask(form,{...t,kind:'lecture'},true);
  if(plan)$('[data-delete]',form).onclick=()=>{if(confirm('Delete this lecture plan?')){remove('plans',plan.id);dialog.close()}};
}
export function editor(mode='start',item=null){
  const manual=mode!=='start';
  const t=item||fallback(document.body.dataset.course||courses[0].id);
  const spans=item?.spans||[[Date.now()-1800000,Date.now()]];
  const review=mode==='review';
  const field=(v,index)=>`<label>${index?'End':'Start'}<input type="datetime-local" step="1" required name="instant" value="${stamp(v)}"></label>`;
  const form=modal(({start:'Study timer',manual:'Add study time',edit:'Edit session',review:'Review long timer'})[mode],
    chooser(t)+(manual?`<p>Times in ${h(data.settings.zone)}. ${review?'Check for sleep or time away before saving.':'Only record time you studied.'}</p>${spans.map(span=>`<div class="choose-grid">${span.map(field).join('')}</div>`).join('')}`:
    '<p>The timer keeps running while you work elsewhere. Finish it to include the time in your study history.</p>'),
    manual?'Save session':'Start timer',f=>{
      const item=chosen(f,t);
      if(!manual){publish(item);return}
      const times=Array.from(f.querySelectorAll('[name=instant]'),e=>parse(e.value));
      const ranges=spans.map(([a,b],i)=>{
        const start=times[2*i],end=times[2*i+1];
        return [Math.floor(a/1000)===start/1000?a:start,Math.floor(b/1000)===end/1000?b:end];
      });
      if(ranges.some(([a,b],i)=>!(b>a)||b>Date.now()+1000||(i&&a<ranges[i-1][1])))throw Error('Use non-overlapping intervals with an end after the start, no later than now.');
      if(ranges.some(([a,b])=>b-a>7*86400000))throw Error('Shorten each interval to seven days or less before saving.');
      write('sessions',{...item,spans:ranges,id:review?t.sessionId:t.id||crypto.randomUUID(),source:'manual'},!review);
      if(review)remove('timers','main');
    },mode==='edit'||review?'<button type="button" class="plain" data-remove>Delete session</button>':'');
  selectTask(form,t);
  const del=$('[data-remove]',form);
  if(del)del.onclick=()=>{if(confirm('Delete this session and remove the time from your totals?')){remove(review?'timers':'sessions',review?'main':t.id);dialog.close()}};
}
export const edit=id=>editor('edit',data.sessions[id]);
export const timerKind=t=>({lecture:'lecture',labs:'lab',assignments:'lab',readings:'reading',papers:'reading',debugging:'debugging'})[t?.kind]||'idle';
let target;
export function setTimerItem(t){target=t;}
export function connectTimer(bit){
  const panel=$('.bit-timer',bit);
  $('[data-bit-toggle]',panel).onclick=()=>toggleTimer();
  $('[data-bit-reset]',panel).onclick=resetTimer;
  $('[data-bit-finish]',panel).onclick=()=>{
    const t=active();
    bit.dismiss(true);
    if(t)finish(t);
  };
}
export function renderTimer(){
  const t=active();
  const bit=$('study-bit');
  const panel=$('.bit-timer',bit);
  panel.hidden=!t;
  if(t){
    $('b',panel).textContent=t.title;
    $('[data-bit-toggle]',panel).textContent=t.started?'Pause':'Resume';
  }
  bit.positionPanel();
  const location=$('#timer')||$('#running');
  $('#running').hidden=location!==$('#running')||!t;
  if(!t&&location.id==='running'){location.innerHTML='';return;}
  const controls=t?`<div><b>${h(t.title)}</b><output id="elapsed" aria-live="off"></output></div>
    <div class="tools"><button class="plain" data-pause>${t.started?'Pause':'Resume'}</button><button class="action" data-finish>Finish</button><button class="plain" data-discard>Discard</button></div>
    <p class="timer-tip">Finish to save. Time continues in other apps.</p>`:
    `<div class="tools"><button type="button" class="plain" data-start>${target?.kind==='lecture'?'Manual timer':'Start timer'}</button><button class="plain" data-log>Add session</button>${target?.kind==='lecture'?'<button class="plain" data-plan>Plan lecture</button>':''}</div>
    <p class="timer-tip" id="video-note">${target?.kind==='lecture'?'YouTube time is recorded during playback when available. Use a manual timer when watching outside this page.':'Time a study session here or choose an item below.'}</p>`;
  location.innerHTML=`<div class="study-timer"><div>${controls}</div></div>`;
  if(t){
    $('[data-pause]',location).onclick=()=>toggleTimer();
    $('[data-finish]',location).onclick=()=>finish(t);
    $('[data-discard]',location).onclick=()=>{if(confirm('Discard this unsaved timer?'))remove('timers','main')};
    tick();
  }else{
    $('[data-start]',location).onclick=()=>editor('start',target);
    $('[data-log]',location).onclick=()=>editor('manual',target);
    if($('[data-plan]',location))$('[data-plan]',location).onclick=()=>planEditor(null,target);
  }
}
function tick(){
  const display=$('#elapsed'),t=active();
  if(!display||!t)return;
  const elapsed=sum(closeTimer(t));
  const time=clock(elapsed);
  $('.bit-elapsed').textContent=time;
  display.textContent=time+(t.started?'':' · Paused');
  if(elapsed>=6*3600000)display.textContent+=' · Review before saving';
  if(t.started&&elapsed>=50*60000){
    const block=Math.floor(elapsed/(50*60000));
    events.dispatchEvent(new CustomEvent('stretch',{detail:{session:t.sessionId,block}}));
  }
}
setInterval(()=>{if(!document.hidden)tick()},1000);
document.addEventListener('visibilitychange',tick);
document.addEventListener('click',event=>{
  const btn=/** @type {HTMLElement} */(event.target).closest('[data-time]');
  if(btn)editor('start',tasks[btn.getAttribute('data-time')]);
});
