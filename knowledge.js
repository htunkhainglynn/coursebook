import {journal as j,journey,routineFor} from './journey-store.js';
import {user} from './cloud.js';
import {h,tasks,courses,$} from './timer.js';
import {sitePath} from './paths.js';
import {topics,dimensions} from './journey-rules.js';
import {perform} from './performance.js';
import {concepts,conceptList,isConcept,emptyMap,summarize,states,mastery,evidence,reviewQueue} from './concepts.js';

const date=at=>new Date(at).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
const courseOf=id=>courses.find(c=>c.id===id);
const projects=Object.values(tasks).filter(t=>t.kind==='labs');
const projectOf=id=>projects.find(t=>t.task===id);
const title=id=>concepts[id]?.name||courseOf(id)?.name||projectOf(id)?.title;
const projectTopics=project=>{
  const direct=conceptList.filter(t=>t.sources.includes(project.task)).map(c=>c.id);
  return direct.length?direct:conceptList.filter(t=>t.course===project.course).map(c=>c.id);
};
const link=(id,label,style='')=>`<a class="${style}" href="#${id}">${h(label)}</a>`;
const button=(key,label,style='secondary')=>`<button type="button" class="${style}" data-map="${key}">${h(label)}</button>`;
const submit=label=>`<button type="submit" class="action">${label}</button>`;
const field=(name,label,value='',max=3000,required=false,lines=3)=>`<label>${label}<textarea name="${name}" rows="${lines}" maxlength="${max}" ${required?'required':''}>${h(value)}</textarea></label>`;
const options=(list,current)=>list.map(id=>`<option value="${id}" ${id===current?'selected':''}>${h(title(id))}</option>`).join('');
const all=conceptList.map(c=>c.id);
const select=(name,label,current,ids=all)=>`<label>${label}<select name="${name}">${options(ids,current)}</select></label>`;
const badge=id=>{
  const {state}=mastery(j,id);
  return `<span class="kstate ${state}">${states[state]}</span>`;
};
const signIn=`<a class="action" href="${sitePath('/account/')}">Sign in to save your learning →</a>`;
const data=()=>j.knowledge||emptyMap();
const related=c=>[...new Set([...c.related,...conceptList.filter(t=>t.needs.includes(c.id)||t.related.includes(c.id)).map(t=>t.id)])].filter(id=>!c.needs.includes(id));
const labels={lecture:'Lecture',labs:'Lab',readings:'Reading',papers:'Paper',assignments:'Assignment'};
function resources(id){
  return `<div class="ksources">${concepts[id].sources.map(key=>{
    const t=tasks[key];
    return `<a href="${sitePath(t.url)}"><small>${labels[t.kind]} · ${h(courseOf(t.course).code)}</small><span>${h(t.title)}${t.pages?' · '+h(t.pages):''} ↗</span></a>`;
  }).join('')}</div>`;
}
function graph(id){
  const c=concepts[id],project=projectOf(id),course=courseOf(c?.course||project?.course||id);
  const children=conceptList.filter(t=>t.course===id).map(t=>t.id);
  const labs=projects.filter(t=>t.course===id).map(t=>t.task);
  const left=c?[...c.needs,course.id]:project?[course.id]:labs.length?children:children.splice(0,Math.floor(children.length/2));
  const right=c?related(c):project?projectTopics(project):labs.length?labs:children;
  const height=Math.max(228,Math.max(left.length,right.length)*80+18);
  const branch=(ids,start)=>ids.map((key,i)=>{
    const center=(i+.5)*100/ids.length;
    const lab=projectOf(key);
    const type=lab?'Project':!concepts[key]?'Course':project?'Topic':!c?concepts[key].kind:start?'Prerequisite':'Related';
    const state=concepts[key]?mastery(j,key).state:'course';
    return `<a class="knode ${start?'left':'right'} ${state}" style="top:${center}%" href="#${key}" title="${h(title(key))}">
      <small>${type}</small><strong>${h(lab?.title||concepts[key]?.name||course.code)}</strong>
      ${states[state]?`<span class="sr-only">${states[state]}</span>`:''}</a>`;
  }).join('');
  const curves=(ids,start)=>ids.map((_,i)=>`<path vector-effect="non-scaling-stroke" d="M50 50 C${start?31:69} 50 ${start?35:65} ${(i+.5)*100/ids.length} ${start?16:84} ${(i+.5)*100/ids.length}" />`).join('');
  return `<div class="kview" tabindex="0" aria-label="Connected topics. Scroll to pan at higher zoom.">
    <div class="kgraph" style="height:${height}px">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${curves(left,true)}${curves(right,false)}</svg>
      ${branch(left,true)}
      <div class="knode focus"><small>${c?.kind||(project?'Project':'Course')}</small><strong>${h(title(id))}</strong></div>
      ${branch(right,false)}
    </div></div>`;
}
function trail(k,mode){
  const f=k.path.at(-1);
  if(!f)return '';
  return `<section class="ktrail"><div><small>${k.path.length>1?'Side quest · '+(k.path.length-1):'Main path'}</small>
    <div>${k.path.map(t=>link(t.concept,title(t.concept))).join(' → ')}</div>
    ${mode==='resume'?'':`<strong>${h(f.objective)}</strong>`}</div>
    <div class="krow">${mode==='resume'?'':link(f.concept+'/resume','Resume learning','action')}
      ${k.path.length>1?button('back','Return to '+title(k.path.at(-2).concept)):''}</div></section>`;
}
function explorer(id,k){
  const project=projectOf(id);
  const c=concepts[id],f=k.path.at(-1),active=k.active;
  const teach=active?active.concept+'/check':id+'/teach';
  const saved=k.path.findIndex(t=>t.concept===id);
  const summary=c?mastery(j,id):null;
  return `<div class="krow ksearch">
    <input type="search" aria-label="Find a course, project or concept" placeholder="Find a concept, project or course…" autocomplete="off">
    <select aria-label="Filter by progress" id="kfilter"><option value="">All progress</option>${Object.entries(states).map(([v,s])=>`<option value="${v}">${s}</option>`).join('')}</select>
    ${button('browse','All topics')}</div>
    <div id="kresults" hidden></div>
    <section class="kboard">
      <div class="krow kzoom"><span>Connections</span>${button('minus','−')}${button('reset','100%')}${button('plus','+')}</div>
      ${graph(id)}
      <div class="klegend">${Object.entries(states).map(([key,label])=>`<span class="kstate ${key}">${label}</span>`).join('')}</div>
    </section>
    ${c?`<section class="kdetail">
      <div><div class="krow"><h2>${h(c.name)}</h2>${badge(id)}</div>
        <p>${h(c.prompt)}</p>
        ${summary.last?`<small>Last check · ${summary.last.score}%${summary.due>Date.now()?' · Review '+date(summary.due):''}</small>`:''}
        <div class="krow">${user?`${link(teach,active?'Continue check · '+title(active.concept):'Teach Bit','action')}
          ${!f||f.concept===id?link(id+'/checkpoint',f?'Update checkpoint':'Save checkpoint','secondary'):''}
          ${saved<0||f?.concept===id?link(id+'/quest','Start side quest','secondary'):''}` :signIn}</div>
        <div class="krow klinks">${link(id+'/notes','Notes · '+k.notes.filter(n=>n.concept===id).length)}
          ${link(id+'/diary','Debug diary · '+k.diary.filter(d=>d.concepts.includes(id)).length)}
          ${link(id+'/history','Learning history')}</div></div>
      <div><h3>Study material</h3>${resources(id)}</div></section>`:
      project?`<h2>${h(project.title)}</h2><p>Explore the connected course topics or save this project as your objective.</p>
        <div class="krow"><a class="action" href="${sitePath(project.url)}">Open project ↗</a>
        ${!user?signIn:f?'':link(projectTopics(project)[0]+'/checkpoint/'+id,'Save project checkpoint','secondary')}</div>`:
      `<div class="krow"><h2>${h(title(id))}</h2><a class="secondary" href="${sitePath(courseOf(id).url)}">Open course ↗</a></div>`}
    <div class="kcourses"><h3>Courses</h3><div class="krow">${courses.map(t=>link(t.id,t.name)).join('')}</div></div>`;
}
const importer=(name)=>`<details><summary>Import context from a text file</summary>
  <p>Choose plain text, Markdown or JSON. Review the text before saving. Omit secrets and other people’s data.</p>
  <input type="file" data-import="${name}" accept=".md,.txt,.json,text/plain" aria-label="Choose context file"></details>`;
function checkpoint(id,k,quest,source){
  const project=projectOf(source);
  const f=k.path.at(-1)||{concept:id,objective:project?.title||title(id),project:project?.task},current=f.concept;
  const targets=[...new Set([...(id===current?[]:[id]),...concepts[current].needs,...related(concepts[current]),...all])]
    .filter(t=>t!==current&&!k.path.some(p=>p.concept===t));
  return `<form data-save="${quest?'quest':'checkpoint'}"><h2>${quest?'Start a side quest':'Save checkpoint'}</h2>
    <p>${quest?'Save your place in '+h(title(current))+' before exploring a new topic.':'Keep enough detail to restart without retracing your steps.'}</p>
    <input type="hidden" name="project" value="${h(f.project)}">
    ${quest?select('target','Explore next',targets[0],targets):''}
    ${field('objective','Current objective',f.objective,240,true,1)}
    ${field('progress','Implementation progress',f.progress)}
    ${importer('progress')}
    ${field('questions','Unresolved questions',f.questions,3000,false,2)}
    ${field('files','Relevant files or project references',f.files,3000,false,2)}
    ${field('next','Next action when you return',f.next,500,true,2)}
    ${button('summarize','Generate session summary')}
    ${field('summary','Session summary · editable',f.summary,12000,false,5)}
    ${submit(quest?'Save & start side quest':'Save checkpoint')}</form>`;
}
function frameBody(f){
  return [['Progress',f.progress],['Questions',f.questions],['Files',f.files],['Summary',f.summary]]
    .filter(([,value])=>value).map(([label,value])=>`<h3>${label}</h3><p>${h(value)}</p>`).join('');
}
function resume(k){
  const f=k.path.at(-1);
  if(!f)return '<p>No paused path. Choose a concept and save a checkpoint.</p>';
  return `<section><h2>${h(f.objective)}</h2><div class="kcall"><small>Next action</small><p>${h(f.next)}</p></div>
    <div class="krow">${link(f.concept,'Explore '+title(f.concept),'action')}${link(f.concept+'/checkpoint','Update checkpoint','secondary')}
    ${link(f.concept+'/quest','Start side quest','secondary')}</div>
    ${f.project?`<a href="${sitePath(projectOf(f.project).url)}">Open project ↗</a>`:''}
    ${frameBody(f)}${resources(f.concept)}
    ${k.path.length===1?button('end','Archive path'):k.path.length>2?button('root','Return to main path · '+title(k.path[0].concept)):''}</section>`;
}
function notes(id,k){
  return `<h2>Notes · ${h(title(id))}</h2><form data-save="note">
    ${field('note','What do you understand or still find difficult?','',6000,true,5)}${importer('note')}
    <label>Self-assessment<select name="rating"><option value="">Still learning</option><option value="understood">I understand this</option><option value="again">Review needed</option></select></label>
    ${submit('Save note')}</form>
    ${k.notes.filter(n=>n.concept===id).reverse().map(n=>`<article><small>${date(n.at)} · Self-assessed · ${states[n.rating==='again'?'due':n.rating||'learning']}</small><p>${h(n.note)}</p></article>`).join('')}`;
}
const diaryFields={problem:'Problem or error',hypothesis:'Initial hypothesis',steps:'Investigation steps',cause:'Root cause',solution:'Final solution',code:'Code snippet',files:'Files and project references'};
function diary(id,k,key){
  const entries=k.diary.filter(d=>d.concepts.includes(id)).reverse();
  return `<h2>Debug diary</h2><p>Linked to ${h(title(id))} and Learning Memories.</p>
    <details ${entries.length?'':'open'}><summary>New entry</summary><form data-save="diary">
    ${Object.entries(diaryFields).map(([key,label])=>field(key,label,'',key==='code'?10000:3000,key==='problem',key==='code'?5:2)).join('')}
    ${importer('code')}
    <details><summary>Link more concepts</summary><div class="kchoices">${all.filter(t=>t!==id).map(t=>`<label><input type="checkbox" name="concepts" value="${t}">${h(title(t))}</label>`).join('')}</div></details>
    ${submit('Save diary entry')}</form></details>
    ${entries.map(d=>`<details ${key===d.id?'open':''}><summary>${date(d.at)} · ${h(d.problem.slice(0,80))}</summary>
      <div class="krow">${d.concepts.map(t=>link(t,title(t))).join('')}</div>
      ${Object.entries(diaryFields).filter(([key])=>d[key]).map(([key,label])=>`<h3>${label}</h3>${key==='code'?`<pre><code>${h(d[key])}</code></pre>`:`<p>${h(d[key])}</p>`}`).join('')}</details>`).join('')}`;
}
function teach(id,k,review){
  if(k.active)return checkForm(k.active);
  return `<form data-save="teach">
    <h2>${review?'Daily review':'Teach Bit'} · ${h(title(id))}</h2>
    <div class="kask"><img src="${sitePath('/closet/rank-baby.webp')}" alt="Bit"><strong>${h(concepts[id].prompt)}</strong></div>
    <p>Try from memory. Your explanation is self-assessed. Bit uses prepared follow-ups and scores four scenarios on the server. AI assessment is off.</p>
    ${field('explanation','Explain it to Bit in your own words','',4000,true,5)}
    <label>What should Bit ask about?<select name="focus">
      <option value="apply">A practical example</option><option value="trade">Design trade-offs</option>
      <option value="debug">A failure I might have missed</option></select></label>
    ${submit('Save & get follow-up')}</form>`;
}
function checkForm(a){
  if(!a)return '<p>No unfinished check.</p>';
  return `<form data-save="grade"><h2>${h(title(a.concept))} · Follow-up</h2>
    <details><summary>Your explanation</summary><p>${h(a.explanation)}</p></details>
    ${field('reasoning',h(a.follow),a.reasoning,4000,true,4)}
    <p>Self-check your reasoning. Did you explain why, a trade-off and a way to test it?</p>
    <h3>Scenario check</h3><small>All four answers must be correct for verification. Enter whole numbers for traces and applications.</small>
    ${a.questions.map((q,i)=>`<fieldset><legend>${i+1} · ${dimensions[i]}</legend><p>${h(q.prompt)}</p>
      ${q.options?q.options.map(s=>`<label class="koption"><input type="radio" required name="q${i}" value="${h(s)}" ${a.draft?.[i]===s?'checked':''}>${h(s)}</label>`).join(''):
      `<input type="text" name="q${i}" value="${h(a.draft?.[i])}" aria-label="${dimensions[i]} answer" required maxlength="30" pattern="[+\\-]?[0-9]+">`}</fieldset>`).join('')}
    <div class="krow">${submit('Check answers')}<button class="secondary" type="submit" formnovalidate name="draft">Save & exit</button></div></form>`;
}
function comparison(rows){
  if(rows.length<2)return '';
  const before=rows[rows.length-2],after=rows.at(-1);
  const missed=(a,d)=>a.questions.some((q,i)=>(q.dim??i)===d&&!q.correct);
  const corrected=dimensions.filter((label,i)=>missed(before,i)&&!missed(after,i));
  return `<div class="kcall"><small>Previous → latest</small><h3>${before.score}% → ${after.score}%</h3>
    ${corrected.length?`<p>Improved · ${corrected.join(', ')}</p>`:''}
    ${before.explanation&&after.explanation?`<h3>Then</h3><p>${h(before.explanation)}</p><h3>Now</h3><p>${h(after.explanation)}</p>`:''}</div>`;
}
function answers(a){
  return `${a.explanation?`<details><summary>Written reflection · self-assessed</summary><p>${h(a.prompt)}</p><p>${h(a.explanation)}</p><p>${h(a.follow)}</p><p>${h(a.reasoning)}</p></details>`:''}
    ${a.questions.map((q,i)=>`<details ${q.correct?'':'open'}><summary>${q.correct?'✓ Correct':'Revisit'} · ${dimensions[q.dim??i]}</summary>
      <p>${h(q.prompt)}</p><p>Your answer · ${h(q.response)}</p>
      ${!q.correct?`<p>Expected · ${h(q.answer)}</p>`:''}<p>${h(q.why)}</p></details>`).join('')}`;
}
function result(id,key){
  const history=evidence(j,id),index=history.findIndex(a=>a.id===key),a=history[index];
  if(!a)return '<p>Assessment unavailable.</p>';
  const credit=topics[id]?'This counts toward level test topics.':'This topic is outside the level test syllabus.';
  return `<h2>${h(title(id))} · ${a.score}%</h2>
    <p>${a.passed?'Objectively verified · '+credit:'Review needed · Check the reasoning below and try again.'}</p>
    ${j.scholar===a.at?'<div class="kcall"><strong>Concept scholar earned</strong><p>Scholar spiral is now available in Celebration Studio.</p></div>':''}
    ${comparison(history.slice(0,index+1))}
    <div class="krow">${a.review?link(id+'/review','Continue review','action'):link(id,a.passed?'Back to map':'Study this topic','action')}
    ${!a.passed?link(id+'/teach','Try again','secondary'):`<a class="secondary" href="${sitePath('/bit/#tests')}">Level tests →</a>`}
    ${link(id+'/notes','Reflect in notes')}</div>
    ${answers(a)}<h3>${a.passed?'Go deeper':'Recommended material'}</h3>${resources(id)}`;
}
function historyPanel(id,k){
  const rows=evidence(j,id);
  return `<h2>Learning history · ${h(title(id))}</h2>${comparison(rows)}
    ${rows.reverse().map(a=>`<article><small>${date(a.at)} · ${a.level?'Level test':a.review?'Daily review':'Teach Bit'}</small>
      <div>${link(id+'/result/'+a.id,a.score+'% · '+(a.passed?'Verified':'Review needed')+' →')}</div></article>`).join('')||'<p>No checks yet.</p>'}
    <h3>Saved checkpoints</h3>${k.checkpoints.filter(f=>f.concept===id).reverse().map(f=>`<details><summary>${date(f.at)} · ${h(f.objective)}</summary>
      <p>Next · ${h(f.next)}</p>${frameBody(f)}</details>`).join('')||'<p>No checkpoints for this topic.</p>'}
    <div class="krow">${link(id+'/notes','Notes')}${link(id+'/diary','Debug diary')}<a href="${sitePath('/bit/#history')}">Learning Memories →</a></div>`;
}
function daily(k){
  const today=new Date().toDateString(),done=k.checks.filter(a=>a.review&&new Date(a.at).toDateString()===today);
  const queue=reviewQueue(j).filter(r=>!done.some(a=>a.concept===r.id));
  return {done,queue:queue.slice(0,Math.max(0,k.limit-done.length))};
}
function review(k){
  const {done,queue}=daily(k);
  const next=queue[0];
  const hard=all.filter(t=>evidence(j,t).some(a=>!a.passed));
  return `<h2>Daily review</h2>
    <p>${done.length} of ${k.limit} today · Missed questions, overdue checks and prerequisites come first.</p>
    ${k.active?link(k.active.concept+'/check','Continue '+title(k.active.concept),'action'):
      next?link(next.id+'/recall','Review '+title(next.id)+' →','action'):'<div class="kcall">You’re caught up for today. You can still practice any topic.</div>'}
    ${queue.map(r=>`<article>${link(r.id,title(r.id))}<small>${r.last?'Last score · '+r.last.score+'%':'Self-assessed'} · Due ${date(r.due)}</small></article>`).join('')}
    <form data-save="limit" class="krow"><label>Concepts per day <input type="number" name="limit" min="1" max="10" value="${k.limit}" required></label>${submit('Set limit')}</form>
    <p>Correct checks return after 1, 3, 7 and then 14 days. An incorrect check moves a topic back into review. Your unlocks stay yours.</p>
    ${hard.length?`<h3>Previously difficult</h3><div class="krow">${hard.map(t=>link(t+'/history',title(t))).join('')}</div>`:''}`;
}
export async function knowledgeMap(root,bit,awards){
  let busy=false,zoom=1,loaded=!user;
  const current=()=>location.hash.slice(1).split('/');
  const show=(route)=>{
    if(location.hash==='#'+route)render();
    else location.hash=route;
  };
  function render(){
    const k=data(),[key,mode,arg]=current();
    const id=isConcept(key)||courseOf(key)||projectOf(key)?key:k.path.at(-1)?.concept||'lsm';
    const topic=isConcept(id)?id:'lsm';
    const panel=()=>{
      if(mode&&!user)return signIn;
      switch(mode){
        case 'resume':return resume(k);
        case 'checkpoint':case 'quest':return checkpoint(topic,k,mode==='quest',arg);
        case 'notes':return notes(topic,k);
        case 'diary':return diary(topic,k,arg);
        case 'teach':case 'recall':return teach(topic,k,mode==='recall');
        case 'check':return checkForm(k.active);
        case 'history':return historyPanel(topic,k);
        case 'review':return review(k);
        case 'result':return result(topic,arg);
        default:return explorer(id,k);
      }
    };
    root.innerHTML=`<div class="khead"><h1>Knowledge map</h1>
      ${mode?link(id,'← Back to map','secondary'):`<div class="krow">${link(topic+'/review','Daily review'+(user?' · '+daily(k).queue.length:''),'secondary')}${link(topic+'/diary','Debug diary','secondary')}</div>`}</div>
      <div role="alert" id="kerror"></div>
      ${!mode||mode==='resume'?trail(k,mode):''}
      <div class="${mode?'kpanel':''}">${panel()}</div>`;
    zoom=1;
    if($('.kview',root))scale(1);
    window.scrollTo({top:0,behavior:'instant'});
  }
  function error(e){
    const alert=$('#kerror',root);
    alert.textContent=e.message;
    alert.scrollIntoView({block:'nearest'});
  }
  async function load(){
    try{if(user)await journey();loaded=true;render()}
    catch{root.innerHTML='<h1>Knowledge map</h1><p>Unable to load your saved path. Check your connection.</p>'+button('retry','Retry')}
  }
  function scale(value){
    zoom=Math.min(1.8,Math.max(.8,value));
    const view=$('.kview',root),graph=$('.kgraph',root);
    graph.style.zoom=zoom;
    graph.style.width=view.clientWidth+'px';
    $('[data-map=reset]',root).textContent=Math.round(zoom*100)+'%';
    view.scrollLeft=(view.scrollWidth-view.clientWidth)/2;
  }
  function search(){
    const q=$('input[type=search]',root).value.trim().toLowerCase();
    const state=$('#kfilter',root).value;
    const results=$('#kresults',root);
    const ids=[...all,...courses.map(c=>c.id),...projects.map(p=>p.task)].filter(t=>{
      const c=concepts[t],course=courseOf(c?.course||projectOf(t)?.course||t);
      return (!state||c&&mastery(j,t).state===state)&&[title(t),course.name,course.code,c?.kind,c?.prompt].join(' ').toLowerCase().includes(q);
    });
    results.hidden=false;
    results.innerHTML=ids.map(t=>`<a href="#${t}">${h(title(t))}${concepts[t]?badge(t):projectOf(t)?'<small>Project</small>':'<small>Course</small>'}</a>`).join('')||'<p>No matches. Try another search or progress filter.</p>';
  }
  async function save(fields){
    if(busy||!user)return;
    busy=true;root.setAttribute('aria-busy','true');
    const {action}=fields,prior=data(),previous=prior.active&&mastery(j,prior.active.concept).last;
    try{
      await journey('knowledge',fields);
      const k=data(),id=k.path.at(-1)?.concept;
      if(action==='grade'){
        const a=k.checks.at(-1);
        show(a.concept+'/result/'+a.id);
        const improved=previous&&a.score>previous.score;
        if(a.passed||improved){
          const preset=routineFor(['test','award','default'],awards);
          perform(bit,preset||{steps:[a.passed?'scholar':'lecture','dance'],effect:'Sparkles',wear:[]},a.passed?'Mastery verified':'You improved!');
        }else bit.react('hug');
      }else if(action==='draft')show(k.active.concept);
      else if(action==='teach'){bit.react('wave');show(k.active.concept+'/check')}
      else if(action==='limit')render();
      else if(action==='quest'){bit.react('soar',1600);show(id)}
      else if(action==='diary'){bit.react('wink');show(fields.concepts[0]+'/diary/'+k.diary.at(-1).id)}
      else if(action==='note'){bit.react(fields.rating==='understood'?'lecture':'hug');render()}
      else if(action==='end')show(fields.concept);
      else{bit.react(action==='return'?'bounce':'hug',1500);show(id+'/resume')}
    }catch(e){error(e)}
    finally{busy=false;root.removeAttribute('aria-busy')}
  }
  root.addEventListener('click',e=>{
    const target=e.target.closest('button,a');
    if(!target||busy)return;
    const k=data(),action=target.dataset.map;
    if(target.matches('a')&&target.hash===location.hash&&target.closest('#kresults'))render();
    if(action==='retry')load();
    if(action==='browse'){
      if($('#kresults',root).hidden)search();
      else $('#kresults',root).hidden=true;
    }
    if(['minus','reset','plus'].includes(action))scale(action==='reset'?1:zoom+(action==='minus'?-.2:.2));
    if(action==='summarize'){
      const fields=Object.fromEntries(new FormData(target.form));
      target.form.elements.summary.value=summarize(fields);
    }
    if(['back','root','end'].includes(action)){
      const concept=k.path.at(-1).concept;
      if(action==='end')save({action,concept});
      else save({action:'return',concept,index:action==='root'?0:k.path.length-2});
    }
  });
  root.addEventListener('input',e=>{if(e.target.matches('input[type=search],#kfilter'))search()});
  root.addEventListener('change',async e=>{
    const name=e.target.dataset.import;
    if(!name)return;
    const file=e.target.files[0],box=e.target.form.elements[name];
    if(!file)return;
    try{
      if(file.size>40000||!(/\.(md|txt|json)$/i.test(file.name)))throw Error('Choose a small .txt, .md or .json file.');
      const text=[box.value,await file.text()].filter(Boolean).join('\n');
      if(text.includes('\0')||text.length>box.maxLength)throw Error('Paste a shorter text excerpt. This field holds '+box.maxLength+' characters.');
      box.value=text;box.focus();
    }catch(e){error(e)}
  });
  root.addEventListener('submit',e=>{
    e.preventDefault();
    const form=e.target,action=form.dataset.save,fields=new FormData(form);
    const [id,mode]=current();
    const concept=isConcept(id)?id:'lsm';
    const k=data();
    if(action==='grade')save({action:e.submitter?.name==='draft'?'draft':'grade',id:k.active.id,reasoning:fields.get('reasoning'),answers:k.active.questions.map((q,i)=>fields.get('q'+i)||'')});
    else if(action==='limit')save({action,limit:Number(fields.get('limit'))});
    else if(action==='diary')save({...Object.fromEntries(fields),action,concepts:[concept,...fields.getAll('concepts')]});
    else if(action==='checkpoint'||action==='quest'){
      const frame=Object.fromEntries(fields);
      if(!String(frame.summary).trim())frame.summary=summarize(frame);
      save({...frame,action,concept:k.path.at(-1)?.concept||concept});
    }
    else save({...Object.fromEntries(fields),action,concept,review:mode==='recall'});
  });
  addEventListener('resize',()=>{if($('.kview',root))scale(zoom)});
  addEventListener('hashchange',()=>{
    if(!loaded)return;
    if(user&&['history','review'].includes(current()[1]))load();
    else render();
  });
  addEventListener('focus',()=>{if(loaded&&user&&!busy&&!current()[1])load()});
  await load();
}
