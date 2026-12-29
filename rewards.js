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
const assignmentKeys=course=>(original[course]?.required||[]).filter(key=>key.startsWith('assignments-')).map(key=>course+':'+key);

export function previewReward(bit,awards,id,course){
  const item=awards.find(a=>a.id===id);
  if(item?.metric==='programs'&&programCourses.includes(course)){
    const keys=assignmentKeys(course);
    const name=courses.find(c=>c.id===course).name;
    return previewPiece(bit,{id,title:item.wear,goal:'Finish all '+keys.length+' assignments in '+name,progress:item.name+' · '+(item.earned?'Unlocked':keys.filter(checked).length+' / '+keys.length+' complete')});
  }
  if(item)return previewPiece(bit,{id,title:item.wear,goal:item.description,progress:item.name+' · '+(item.earned?'Unlocked':item.progress)});
  const rank=stages.find(r=>r.id===id);
  if(rank)return previewPiece(bit,{id:'',rank:id,title:rank.name,goal:rank.hours?rank.hours+' study hours and a passing level test':'Your starting form',progress:rank.hours&&!journal.wins[id]?'Rank preview':'Unlocked'});
  const gift=gifts.find(g=>g.id===id);
  if(!gift)return;
  const r=owner(id);
  previewPiece(bit,{id,rank:r.hours?r.id:undefined,title:gift.wear,goal:'Pass the '+r.name+' test',progress:journal.wins[r.id]?'Unlocked':'Preview only'});
}

// An assignment advances its course. Only two courses also count toward Make All.
export function assignmentRewards(course,awards,compact=false){
  const keys=assignmentKeys(course);
  if(!keys.length)return '';
  const count=keys.filter(checked).length;
  const rewards=awards.filter(a=>a.metric===course||(a.metric==='programs'&&programCourses.includes(course)));
  const list=compact&&keys.map(key=>`<li><a href="${h(sitePath(tasks[key].url))}">${checked(key)?'✓ ':''}${h(tasks[key].title)}</a></li>`).join('');
  return `<div class="assignment-strip" data-track="${course}">
    <div class="assignment-count">${count} / ${keys.length} assignments complete</div>
    <div class="assignment-prizes">${rewards.map(a=>{
      const program=a.metric==='programs';
      const need=program?'Finish all '+keys.length+' assignments in this course':'All course activities · '+a.progress;
      return `<button type="button" data-reward="${a.id}">${portrait(a.id)}<span><strong>${a.wear}</strong>
      <small>${a.earned?'Unlocked':need}</small><em>Preview 360°</em></span></button>`;
    }).join('')}</div>
    ${compact?`<details><summary>View assignments</summary><ul>${list}</ul></details>`:''}</div>`;
}
export function assignmentCollection(awards){
  return courses.filter(c=>original[c.id]&&assignmentKeys(c.id).length).map(c=>
    `<section><h3>${h(c.name)}</h3>${assignmentRewards(c.id,awards,true)}</section>`).join('');
}
