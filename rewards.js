import {programCourses} from './awards.js';
import {original} from './original.js';
import {data} from './store.js';
import {courses,h,tasks} from './timer.js';
import {sitePath} from './paths.js';
import {previewPiece} from './practice.js';
import {stages,gifts,owner} from './journey-rules.js';
import {journal} from './journey-store.js';

export const portrait=id=>`<img alt="" src="${sitePath('/closet/'+id+'.webp')}">`;
const checked=key=>data.completions[key]?.done&&!data.completions[key].deleted;
const workKeys=(course,kind)=>(original[course]?.required||[]).filter(key=>key.startsWith(kind+'-')).map(key=>course+':'+key);

const keysByKind=Object.fromEntries(['labs','assignments'].map(kind=>[kind,courses.flatMap(c=>workKeys(c.id,kind))]));
export function workTotals(kind){
  const keys=keysByKind[kind];
  return {total:keys.length,count:keys.filter(checked).length};
}
const labCount=keysByKind.labs.length;
const label=(course,kind)=>kind==='assignments'?'assignments':({cs162:'projects','15445':'projects',cs144:'checkpoints'}[course]||'labs');
const unavailable=a=>a.metric==='labs'&&a.goal>labCount&&!a.earned;
const progress=a=>a.earned?(a.at?'Unlocked · '+new Date(a.at).toLocaleDateString():'Unlocked'):a.progress+(unavailable(a)?' · Only '+labCount+' available':'');
export function previewReward(bit,awards,id,course){
  const item=awards.find(a=>a.id===id);
  if(original[course]&&(item?.id==='passed'||(item?.metric==='programs'&&programCourses.includes(course)))){
    const kind=item.id==='passed'?'labs':'assignments';
    const keys=workKeys(course,kind);
    const name=courses.find(c=>c.id===course).name;
    return previewPiece(bit,{id,title:item.wear,goal:'Finish all '+keys.length+' '+label(course,kind)+' in '+name,progress:item.name+' · '+(item.earned?'Unlocked':keys.filter(checked).length+' / '+keys.length+' complete')});
  }
  if(item)return previewPiece(bit,{id,title:item.wear,goal:item.description,progress:item.name+' · '+progress(item)});
  const rank=stages.find(r=>r.id===id);
  if(rank)return previewPiece(bit,{id:'',rank:id,title:rank.name,goal:rank.hours?rank.hours+' study hours and a passing level test':'Your starting form',progress:rank.hours&&!journal.wins[id]?'Rank preview':'Unlocked'});
  const gift=gifts.find(g=>g.id===id);
  if(!gift)return;
  const r=owner(id);
  previewPiece(bit,{id,rank:r.hours?r.id:undefined,title:gift.wear,goal:'Pass the '+r.name+' test',progress:journal.wins[r.id]?'Unlocked':'Preview only'});
}

function prize(a,detail){
  return `<button type="button" data-reward="${a.id}">${portrait(a.id)}<span><strong>${h(a.wear)}</strong>
    <small>${h(detail)}</small><em>Preview 360°</em></span></button>`;
}
export function workRewards(course,awards,kind,compact=false){
  const keys=workKeys(course,kind);
  if(!keys.length)return '';
  const count=keys.filter(checked).length,noun=label(course,kind);
  const rewards=awards.filter(a=>a.metric===course||(kind==='labs'?a.id==='passed':a.metric==='programs'&&programCourses.includes(course)));
  const list=compact&&keys.map(key=>`<li><a href="${h(sitePath(tasks[key].url))}">${checked(key)?'✓ ':''}${h(tasks[key].title)}</a></li>`).join('');
  return `<div class="assignment-strip" data-track="${course}">
    <div class="assignment-count">${count} / ${keys.length} ${noun} complete</div>
    <div class="assignment-prizes">${rewards.map(a=>{
      const need=a.metric===course?'All course activities · '+a.progress:'Finish all '+keys.length+' '+noun+' in this course';
      return prize(a,a.earned?'Unlocked':need);
    }).join('')}</div>
    ${compact?`<details><summary>View ${noun}</summary><ul>${list}</ul></details>`:''}</div>`;
}
// These milestones accumulate across courses, including projects and checkpoints.
export function labMilestones(awards){
  const items=awards.filter(a=>['labs','labCourses','labHours'].includes(a.metric));
  const next=items.find(a=>!a.earned&&!unavailable(a)&&a.metric==='labs');
  return `<div class="lab-goals" data-track="milestones">
    ${next?`<div class="assignment-prizes">${prize(next,'Next · '+next.description+' · '+next.progress)}</div>`:''}
    <details><summary>All lab rewards · ${items.filter(a=>a.earned).length} / ${items.length} unlocked</summary>
      <p>Projects and checkpoints count as labs. Each task counts once.</p>
      <div class="assignment-prizes">${items.map(a=>prize(a,a.description+' · '+progress(a))).join('')}</div>
      <p>Complete 5 labs, study procedure calls and pass <a href="${sitePath('/bit/#challenges')}">Stack Overflow mastery</a> to unlock Double backflip.</p>
    </details></div>`;
}
export function workCollection(awards,kind){
  return (kind==='labs'?labMilestones(awards):'')+courses.filter(c=>workKeys(c.id,kind).length).map(c=>
    `<section><h3>${h(c.name)}</h3>${workRewards(c.id,awards,kind,true)}</section>`).join('');
}
