import {concepts} from './concepts.js';
import {portrait,workCollection} from './rewards.js';
import {animateSpotlight,milestonesPage} from './achievements.js';
import {growth,rankOf} from './growth.js';
import {activity,nextStudy} from './activity.js';
import {rankStudy} from './rank-study.js';
import {data,events} from './store.js';
import {user} from './cloud.js';
import {tasks,names,h,minutes} from './timer.js';
import {sitePath} from './paths.js';
import {original} from './original.js';
import {wardrobe} from './practice.js';
import {journal as j,journey,routineFor} from './journey-store.js';
import {stages,challenges,rules,topics,dimensions,weights,passMark,opportunities,groups,gifts,moves,owner,allowed,unlockedGear,validPreset,occasions,effects} from './journey-rules.js';
import {perform,previewMoves} from './performance.js';

const pages=['room','road','tests','challenges','awards','assignments','labs','history','studio','moves'];
const rule=id=>rules.find(r=>r.id===id);
const reward=r=>[...r.moves.map(id=>moves[id]),gifts.find(g=>g.id===r.gift)?.wear].filter(Boolean).join(' · ');
const date=ms=>new Date(ms).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
const link=id=>{
  const t=tasks[id];
  return t?`<a href="${h(sitePath(t.url))}">${h(t.title)}${t.pages?' · '+h(t.pages):''}</a>`:'';
};
const links=ids=>ids.map(link).filter(Boolean).join(' · ');
const btn=(action,text,value='',primary=false,disabled=false)=>`<button type="button" class="${primary?'action':'jb'}" data-do="${action}" data-id="${h(value)}" ${disabled?'disabled':''}>${h(text)}</button>`;
const tag=(s,ok=false)=>`<span class="jtag ${ok?'met':''}">${h(s)}</span>`;
const options=(rows,selected)=>rows.map(([key,label])=>`<option value="${h(key)}" ${selected===key?'selected':''}>${h(label)}</option>`).join('');
const rubric=['Mechanism · Which step produces the result, and why?', 'Edge case · Give one input or schedule that breaks a naive solution and its expected outcome.', 'Design · Compare your approach with an alternative and explain a cost.'];
const skillNames=skills=>skills.map(k=>topics[k][0]).join(' · ');
const status=(r,e)=>j.wins[r.id]?'Reward unlocked':j.active?.rule===r.id?'In progress':!e.eligible?'Locked':j.attempts.some(a=>a.rule===r.id)?'Review & retry':'Eligible';
function requirements(r,e){
  const won=j.wins[r.id],active=j.active?.rule===r.id;
  const previous=j.attempts.filter(a=>a.rule===r.id).at(-1);
  const check=e.checks.map(c=>`<span>${c.value>=c.goal?'✓':'○'} ${c.label} · ${Math.min(c.value,c.goal)} / ${c.goal}</span>`).join('');
  return `<article class="jrow"><div><h3>${r.name} ${tag(status(r,e),!!won||e.eligible)}</h3>
    ${won?`<p>Passed · ${date(won.at)} · ${skillNames(won.skills)}</p>`:`<div class="jchecks">${check}</div>`}
    <p>Reward · ${reward(r)}</p>
    ${!won&&r.count?`<small>Demonstrate ${r.count} topic${r.count>1?'s':''} from your completed work, including a correct trace in each.</small>`:''}
    ${e.missing.length&&!won?`<details><summary>Remaining course work</summary>${links(e.missing)}</details>`:''}
    ${!won&&r.skills?`<small>${links(r.skills.map(k=>topics[k][1]))}</small>`:''}
    </div><div class="jtools">
      ${previous?btn('review',previous.score+'% · Review',previous.id):''}
      ${won?btn('replay','Replay',won.attempt):active?btn('resume','Resume','',true):e.eligible?btn('start',previous?'Retake':'Start test',r.id,true,!user||!!j.active):''}
    </div></article>`;
}
function coverage(entries,level=false){
  const list=entries[0].covered;
  return `<details class="sources" data-group="topics"><summary>${level?'Which activities count toward a topic?':`Material covered by Level Tests · ${list.length} of ${Object.keys(topics).length} studied`}</summary>
  <p>Complete a listed activity or pass its Teach Bit check to earn topic credit. Checked topics carry over to future ranks.</p>
  ${Object.entries(topics).map(([k,[name,...ids]])=>`<p><b>${list.includes(k)?'✓ ':''}${name}</b><br>${links(ids)}</p>`).join('')}</details>`;
}
function assessment(a){
  return `<form id="level"><p class="kicker">Attempt ${a.number} · Version ${a.version}</p><h2>${rule(a.rule).name}</h2>
    <p>Score ${a.threshold}% overall and at least 60% per topic. Every tracing question is essential. Enter whole numbers without units.</p>
    <p>${dimensions.map((label,i)=>label+' '+weights[i]+'%').join(' · ')}</p>
    ${a.questions.map((q,i)=>`<fieldset><legend>${i+1} · ${topics[q.skill][0]} · ${dimensions[q.dim]} ${q.dim===2?'· Essential':''}</legend><p>${h(q.prompt)}</p>
      ${q.options?q.options.map(x=>`<label><input type="radio" name="q${i}" required value="${h(x)}" ${a.draft[i]===x?'checked':''}> ${h(x)}</label>`).join(''):
        `<input aria-label="Answer ${i+1}" type="text" name="q${i}" maxlength="250" required value="${h(a.draft[i])}">`}
      </fieldset>`).join('')}
    <h3>Practical notebook · self-assessed</h3><p>${h(a.exercise)}</p>
    <label>Explain your design and include code or a trace. Check the mechanism, one edge case and a trade-off. Optional, unscored and never executed.
    <textarea name="reflection" maxlength="4000">${h(a.reflection)}</textarea></label>
    <details><summary>Self-review rubric · record your evidence</summary>
    <p>For each criterion, cite a specific line or example. Mark it partial if your explanation is incomplete, or leave it blank to revisit.</p>
    ${rubric.map((s,i)=>`<label>${s}<textarea maxlength="500" name="evidence">${h(a.evidence?.[i])}</textarea></label>`).join('')}</details>
    <div class="jtools"><button class="action">Submit for grading</button>${btn('save','Save & exit')}${btn('discard','Discard attempt')}</div></form>`;
}
function review(a){
  const misses=a.results.filter(r=>r.points<100);
  return `<p class="kicker">${rule(a.rule).name} · Attempt ${a.number} · ${date(a.finished)} · v${a.version}</p>
    <h2>${a.score}% · ${a.passed?'Passed':'Review & retry'}</h2>
    <p>${a.passed?'You earned '+reward(rule(a.rule))+'.':'We’re getting closer! Revisit '+skillNames(misses.map(m=>m.skill))+' and try again whenever you’re ready.'}</p>
    <p>Pass at ${a.threshold}% overall with at least 60% in every topic and all essential traces correct.</p>
    <div class="jchecks">${a.breakdown.map(d=>tag(d.name+' '+d.correct+'/'+d.total,d.correct===d.total)).join('')}</div>
    ${a.results.map(r=>`<p><b>${topics[r.skill][0]} · ${r.points}%</b> · ${r.essential?'Trace passed':'Essential trace missed'}${r.points>0&&r.points<100?' · Partial understanding':''}</p>`).join('')}
    ${misses.length?'<h3>Focused practice</h3>'+misses.map(r=>`<p>${h(r.exercise)}<br>${links(a.questions.find(q=>q.skill===r.skill).sources)}</p>`).join(''):''}
    <h3>Answer review</h3>${a.questions.map((q,i)=>`<details ${q.correct?'':'open'}><summary>${q.correct?'✓ Correct':'× Incorrect'} · ${topics[q.skill][0]} · ${dimensions[q.dim]} · ${q.correct?q.weight:0}/${q.weight}</summary>
    <p>${h(q.prompt)}</p><p>Your answer · ${h(a.draft[i])}<br>Correct answer · ${h(q.answer)}</p>
    <p>${h(q.why)}</p><small>${links(q.sources)}</small></details>`).join('')}
    <h3>Self-review</h3><p>${h(a.exercise)}</p><pre>${h(a.reflection||'No notes submitted.')}</pre>
    ${rubric.map((s,i)=>`<p><b>${s}</b><br>${h(a.evidence?.[i]||'No evidence recorded · revisit this step.')}</p>`).join('')}
    <p>Check your response against the worked reasoning. Can you justify each step, reproduce an edge case and explain a trade-off? This response was not automatically scored.</p>
    <div class="jtools">${btn('go','All tests','tests')}${a.passed?btn('replay','Replay ceremony',a.id):!j.wins[a.rule]&&!j.active?btn('start','Retake',a.rule,true):''}</div>`;
}
function timeline(stats,awards){
  const rows=[];
  const add=(at,label,action='')=>{if(at>0)rows.push({at,label,action})};
  const records=Object.entries(data.completions).filter(([,r])=>r.done&&!r.deleted&&r.at>0).sort((a,b)=>a[1].at-b[1].at);
  for(const [kind,label] of [['lecture','lecture'],['labs','lab'],['papers','paper'],['readings','reading']]){
    const first=records.find(([id])=>tasks[id]?.kind===kind);
    if(first)add(first[1].at,'First recorded '+label+' · '+tasks[first[0]].title);
  }
  for(const [course,plan] of Object.entries(original)){
    const dates=plan.required.map(k=>data.completions[course+':'+k]).map(r=>r?.done&&!r.deleted?r.at:0);
    if(dates.every(Boolean))add(Math.max(...dates),names[course]+' · Course requirements completed');
  }
  let hours=0;
  for(const day of Object.keys(stats.days).sort()){
    const d=stats.days[day],next=hours+d.ms/3600000;
    for(const n of [1,10,50,100,150,300])if(hours<n&&next>=n)add(Date.parse(day+'T12:00:00'),n+' study hours recorded');
    hours=next;
  }
  for(const a of awards)if(a.earned)add(a.at,a.name+' · '+a.wear);
  for(const n of j.notes)add(n.at,'Reflection · '+n.note);
  const revisit=(id,mode)=>`<a class="jb" href="${sitePath('/map/#'+id+'/'+mode)}">Revisit →</a>`;
  for(const d of j.knowledge?.diary||[])add(d.at,'Debug diary · '+d.problem.slice(0,100),revisit(d.concepts[0],'diary/'+d.id));
  for(const a of j.knowledge?.checks||[])add(a.at,'Teach Bit · '+concepts[a.concept].name+' · '+a.score+'%',revisit(a.concept,'result/'+a.id));
  for(const note of j.knowledge?.notes||[])add(note.at,concepts[note.concept].name+' · '+note.note.slice(0,100),revisit(note.concept,'notes'));
  for(const frame of j.knowledge?.checkpoints||[])if(frame.summary)add(frame.at,'Checkpoint · '+frame.objective,revisit(frame.concept,'history'));
  const last=new Map();
  for(const a of j.attempts){
    const r=rule(a.rule),win=j.wins[a.rule];
    add(a.finished,r.name+' · '+a.score+'% · '+(a.passed?'Passed':'Review'),btn('review','Answers',a.id));
    if(win?.attempt===a.id)add(win.at,(win.from?'Evolved into ':'Mastered ')+r.name+' · '+reward(r),btn('replay','Replay',a.id));
    for(const result of a.results){
      const prior=last.get(result.skill);
      if(prior&&prior.points!==result.points)add(a.finished,topics[result.skill][0]+' · '+prior.points+'% → '+result.points+'% on the next assessment',btn('review','Earlier',prior.id)+btn('review','Later',a.id));
      last.set(result.skill,{points:result.points,id:a.id});
    }
  }
  return `<h2>Learning Memories</h2><form id="note"><label>What can you explain now that you couldn’t before?<textarea required maxlength="2000" name="note" placeholder="Write a reflection…"></textarea></label>
  <button class="jb" ${!user?'disabled':''}>Save reflection</button></form>
  ${rows.length?rows.sort((a,b)=>a.at-b.at).map(r=>`<article class="jrow"><div><small>${date(r.at)}</small><p>${h(r.label)}</p></div><div class="jtools">${r.action}</div></article>`).join(''):'<p>Your first dated completion or reflection will appear here.</p>'}`;
}
function collection(bit){
  const sections=Object.entries(groups).sort(([a],[b])=>Number(b==='Dances')-Number(a==='Dances'));
  return `<h2>Moves & abilities</h2>
  <div class="jtools"><button class="action" data-unlocked-moves>Play unlocked moves</button><a class="jb" href="#studio">Create a routine</a></div>
  ${j.favorites.length?`<h3>Favorites</h3><div class="jtools">${j.favorites.map(id=>btn('preview',moves[id],id,false,!bit.moving)).join('')}</div>`:''}
  <p>Tap a move to preview it. Only unlocked moves can play in a routine.</p>
  ${sections.map(([group,list])=>{
    const ids=Object.keys(list),count=ids.filter(id=>allowed(j,id)).length;
    return `<details class="move-group" data-group="${ids[0]}" ${group==='Dances'?'open':''}>
      <summary>${group} <span>${count} / ${ids.length} unlocked</span></summary>
      ${ids.map(id=>{
        const locked=!allowed(j,id),saved=j.favorites.includes(id);
        return `<div><button data-do="preview" data-id="${id}" ${bit.moving?'':'disabled'}><span aria-hidden="true">▷</span>
          <span>${h(moves[id])}${locked?`<small>${id==='scholar'?'Verify a concept in Teach Bit':'Unlock with the '+owner(id).name+' test'}</small>`:''}</span></button>
          ${user?`<button data-do="favorite" data-id="${id}" aria-pressed="${saved}" aria-label="Favorite ${h(moves[id])}">${saved?'★':'☆'}</button>`:''}</div>`;
      }).join('')}</details>`;
  }).join('')}`;
}
function studio(draft,earned,bit){
  const choices=Object.entries(moves).filter(([k])=>allowed(j,k));
  const gear=unlockedGear(j,earned);
  return `<h2>Celebration Studio</h2><p>Combine up to eight moves. Previews repeat at a slower pace.</p>
  <form id="studio"><div class="jtools"><select aria-label="Movement" id="pick">${options(choices,'')}</select>${btn('add','Add move','',false,draft.steps.length>=8)}${btn('random','Shuffle unlocked moves')}</div>
  <ol>${draft.steps.map((id,i)=>`<li><span>${i+1}. ${moves[id]}</span><div class="jtools">${btn('up','↑',i,false,!i)}${btn('down','↓',i,false,i===draft.steps.length-1)}${btn('cut','Remove',i)}</div></li>`).join('')}</ol>
  <label>Effect <select name="effect">${options(effects.map(e=>[e,e]),draft.effect)}</select></label>
  <details><summary>Accessories · ${draft.wear.length} / 5</summary><p>Choose one per slot. Headwear shares a slot with antennas.</p>
  ${gear.length?gear.map(g=>`<label><input type="checkbox" name="wear" value="${g.id}" ${draft.wear.includes(g.id)?'checked':''}> ${g.wear}</label>`).join(''):'Earn your first accessory to dress Bit here.'}</details>
  <label>Routine name<input name="name" required maxlength="40" value="${h(draft.name)}" placeholder="My victory dance"></label>
  <div class="jtools">${btn('try','▷ Preview routine','',false,!bit.moving||!draft.steps.length)}<button class="action" ${!user||!draft.steps.length?'disabled':''}>Save preset</button></div></form>
  <h3>Saved routines</h3>
  ${j.presets.map(p=>`<article class="jrow"><div><b>${h(p.name)}</b><p>${p.steps.map(k=>moves[k]).join(' → ')}</p></div><div class="jtools">${btn('play','Play',p.id,false,!bit.moving)}${btn('copy','Copy',p.id)}${btn('remove','Delete',p.id)}</div></article>`).join('')||'<p>Save a routine to assign it to an event.</p>'}
  ${j.presets.length?`<h3>Play automatically</h3><p>Changes save immediately. When events overlap, course completion, achievements and daily goals take priority over individual lessons.</p><div class="jcards">${Object.entries(occasions).map(([k,label])=>`<label>${label}<select data-event="${k}">${options([['',k==='default'?'Original celebrations':'Use default'],...j.presets.map(p=>[p.id,p.name])],j.bindings[k])}</select></label>`).join('')}</div>`:''}`;
}
const inspect=(id,title)=>`<button type="button" class="jb" data-reward="${id}" aria-label="Preview ${h(title)} in 360 degrees">360°</button>`;
const rankLabel={baby:'Baby',byte:'Byte',kernel:'Kernel',super:'Superuser',legend:'Legendary'};
function studyStep(rank,entry,stats){
  const item=nextStudy(data,stats.plans,tasks);
  const {topic,minutesLeft,topicsLeft}=rankStudy(rank,entry,stats.totalMs,item);
  const number=item?.task?.split(':lecture-')[1];
  const kind=number?'lecture':({labs:'lab',readings:'reading',papers:'paper',assignments:'assignment'})[item?.kind]||'activity';
  const context=[names[item?.course],number?'Lecture '+number:''].filter(Boolean).join(' · ');
  const time=minutesLeft%60?minutes(minutesLeft*60000):minutesLeft/60+'h';
  const instruction=topic?`Mark this ${kind} complete to earn credit for “${h(topic)}”.`:!topicsLeft?'All required topics covered.':
    minutesLeft?`This ${kind} counts toward study time only.`:'See Test requirements for activities that earn topic credit.';
  const hours=minutesLeft?`Log ${time}${stats.totalMs?' more':''} on any activity.`:'Study time complete.';
  const action=item?'Open '+kind:'Browse courses';
  return {item,context,instruction,hours,action,topic,topicsLeft,minutesLeft};
}
function startRank(next){
  const retry=j.attempts.some(a=>a.rule===next.id);
  return user?btn('start',(retry?'Retake ':'Start ')+next.name+' test',next.id,true):
    `<a class="action" href="${sitePath('/account/')}">Sign in to take the test</a>`;
}
function rankAction(next,entry,stats){
  const details='<a class="rank-details" href="#tests">Test requirements</a>';
  const unlock=r=>`<p>Pass the ${r.name} test to unlock<br><strong>${reward(r)}</strong></p>`;
  if(j.active){
    const active=rule(j.active.rule);
    return `<p>Test in progress · ${skillNames(j.active.skills)}</p>${unlock(active)}${btn('resume','Resume test','',true)}`;
  }
  if(!next)return '<p>You’ve reached the highest rank.</p><a class="jb" href="#tests">Review past tests</a>';
  if(entry.eligible){
    return `<p>All requirements met.</p>${unlock(next)}<div class="jtools">${startRank(next)}${details}</div>`;
  }
  const {item,context,instruction,hours,action}=studyStep(next,entry,stats);
  return `${item?`<small>${h(context)}</small>`:''}
    <p>${item?`<strong>${h(item.title)}</strong><br>`:''}${instruction}<br>${hours}</p>${unlock(next)}
    <div class="jtools"><a class="action" href="${h(sitePath(item?.url||'/'))}">${action} →</a>${details}</div>`;
}
function testProgress(label,value,goal,amount){
  return `<div><div class="jmeter"><span>${label}</span><span>${amount}</span></div>
    <progress aria-label="${label}" max="${goal}" value="${Math.min(value,goal)}"></progress></div>`;
}
function testAction(next,entry,stats){
  if(j.active){
    return `<div><b>Continue your test</b><small>${skillNames(j.active.skills)}</small></div>${btn('resume','Resume test','',true)}`;
  }
  if(!next)return '<b>All ranks earned</b>';
  if(entry.eligible){
    const last=j.attempts.filter(a=>a.rule===next.id).at(-1);
    return `<div><b>You’re ready for the ${next.name} test</b>
      ${last?btn('review','Review last attempt · '+last.score+'%',last.id):''}</div>${startRank(next)}`;
  }
  const {item,context,instruction,action,topic,topicsLeft,minutesLeft}=studyStep(next,entry,stats);
  const credit=topic?instruction:!topicsLeft?'All required topics covered. Log time on any activity.':
    (minutesLeft?instruction+' ':'')+'Find activities for topic credit below.';
  return `<div><span class="kicker">Study next</span>
    <b>${item?h(item.title):'All activities complete'}</b>
    ${context?`<small>${h(context)}</small>`:''}<p>${credit}</p></div>
    <a class="action" href="${h(sitePath(item?.url||'/'))}">${action} →</a>`;
}
function levelTests(next,entries,stats,road){
  const entry=entries.find(e=>e.id===next?.id);
  const active=j.active&&rule(j.active.rule);
  const rank=active||next||stages.at(-1);
  const image=rank.hours?'rank-'+rank.id:rank.gift||rank.id;
  const covered=next?Math.min(next.count,entry.covered.length):0;
  return `<div class="level-tests">
    <h2>Level tests</h2>
    <section>
      <div class="level-rank">${portrait(image)}
        <div><h3>${active||next?rank.name+' test':rank.name} ${active?tag('In progress'):next?tag(status(next,entry),entry.eligible):''}</h3>
          <p>${active||next?'Pass to unlock':'Unlocked'} · ${reward(rank)}</p></div>
      </div>
      ${next&&rank===next?`<div class="level-progress">
        ${testProgress('Study time',stats.totalMs,rank.hours*3600000,minutes(stats.totalMs)+' / '+rank.hours+'h')}
        ${testProgress('Topics',covered,rank.count,covered+' / '+rank.count)}
      </div>`:''}
      <div class="level-action">${testAction(next,entry,stats)}</div>
    </section>
    ${coverage(entries,true)}
    <details data-group="grading"><summary>How to pass</summary>
      <p>Score ${passMark}% overall and at least 60% on each topic. Answer every tracing question correctly. Self-review notes are ungraded. You can retake the test.</p></details>
    <details data-group="results" ${road||!next?'open':''}><summary>Other ranks & past results</summary>
      ${stages.slice(1).filter(r=>!next||r!==rank).map(r=>requirements(r,entries.find(e=>e.id===r.id))).join('')}</details>
    <a class="memories" href="#challenges">Mastery challenges →</a>
  </div>`;
}
function home(current,shown,stats,entries,awards,bit){
  const next=stages[stages.indexOf(current)+1],preview=current!==shown;
  const {count,lab,size}=growth(awards,j.wins);
  const goal=preview?shown:next;
  const entry=entries.find(e=>e.id===goal?.id);
  const inChallenge=!preview&&j.active&&j.active.rule!==goal?.id;
  const unlocked=shown.id==='baby'||!!j.wins[shown.id];
  const meter=goal?.hours&&!inChallenge&&!j.wins[goal.id]?`<div class="jmeter"><b>${preview?'Requirements':'Next · '+goal.name}</b><small>Topics ${Math.min(goal.count,entry.covered.length)}/${goal.count} · ${minutes(stats.totalMs)} / ${goal.hours}h</small></div>
    <progress aria-label="Study hours for ${goal.name}" value="${Math.min(goal.hours,stats.totalMs/3600000)}" max="${goal.hours}"></progress>`:'';
  const growthLabel=count?count+(count===1?' milestone':' milestones')+' earned':'Track milestones';
  return `<section class="jhero" data-rank="${shown.id}">
    <div aria-live="polite" class="jname"><h1 class="kicker">${preview?(unlocked?'Past rank':'Rank preview'):'Bit’s Journey'}</h1>
    <h2>${shown.name}</h2></div>
    <div class="jsky">${bit.hidden?`<div class="jstill" data-form="${shown.id}" style="--growth:${size}">${portrait('rank-'+shown.id)}</div>`:'<div class="bit-home"></div>'}${inspect(shown.id,shown.name)}</div>
    <div class="jranks" role="group" aria-label="Preview ranks">
      ${stages.map(r=>`<button data-do="rank" data-id="${r.id}" aria-pressed="${shown===r}" aria-label="${r===current?'Current rank · ':'Preview '}${r.name}" ${r===current?'aria-current="step"':''}>
        <span>${portrait('rank-'+r.id)}</span>${rankLabel[r.id]}</button>`).join('')}
    </div>
    <div class="jnext">${meter}
    ${preview?`<p>${shown.hours?(unlocked?'Unlocked':'Pass the '+shown.name+' test to unlock')+' · '+reward(shown):'Your starting form'}</p>
      <div class="jtools">${btn('rank','Back to '+current.name,current.id)}${shown.moves.length&&bit.moving?btn('rankShow','Preview moves',shown.id,true):''}</div>`:
    rankAction(next,entry,stats)}
    </div>
    <a class="jbig" href="#awards"><span aria-hidden="true">${portrait(lab?'safe':'hello')}</span><span><b>Achievements</b><small>${growthLabel} · Wardrobe & moves</small></span><span aria-hidden="true">›</span></a>
  </section>`;
}
export async function room(root,bit,awards,wear){
  const initial=()=>({steps:['lecture','moonwalk','flip','dance','burst'],wear:[],effect:'Pixels',name:''});
  let draft=initial(),attempt,mode='',busy=false,loaded=!user;
  let preview='';
  const tab=()=>location.hash==='#gear'?'awards':pages.includes(location.hash.slice(1))?location.hash.slice(1):'room';
  const earned=()=>awards.filter(a=>a.earned).map(a=>a.id);
  const preset=id=>j.presets.find(p=>p.id===id);
  const message=(s,error=false)=>{
    const note=root.querySelector('#jmessage');
    note.textContent=s;note.classList.toggle('error',error);
    if(error)note.scrollIntoView({block:'nearest'});
  };
  function page(){
    const stats=activity(data),entries=opportunities(j,stats,data.completions);
    const current=rankOf(j.wins);
    const next=stages[stages.indexOf(current)+1];
    if(mode==='review')return review(attempt);
    if(mode==='exam'&&j.active)return assessment(j.active);
    if(mode==='ceremony'){
      const a=attempt,r=rule(a.rule),win=j.wins[r.id];
      const from=stages.find(s=>s.id===win.from);
      const prior=j.attempts.slice(0,j.attempts.indexOf(a)).filter(t=>t.passed).flatMap(t=>t.skills);
      const fresh=a.skills.filter(k=>!prior.includes(k));
      return `<section class="ceremony"><p class="kicker">Passed · ${a.score}% · ${date(a.finished)}</p>
      <h2>${from?from.name+' → ':''}${r.name}</h2><div class="bit-home"></div>
      <p>${from?'You turned '+r.hours+' hours of study into a passing demonstration of ':'You demonstrated '}${skillNames(a.skills)}.</p>
      ${fresh.length?'<p>First demonstrated · '+skillNames(fresh)+'</p>':''}
      <h3>Unlocked · ${reward(r)}</h3>
      <div class="jtools">${r.moves.map(id=>btn('preview','▷ '+moves[id],id,false,!bit.moving)).join('')}${r.gift?btn('wardrobe','Open wardrobe'):''}</div>
      <div class="jtools">${btn('review','Review answers',a.id,true)}${btn('go','Record a memory','history')}</div></section>`;
    }
    switch(tab()){
      case 'room':return home(current,stages.find(r=>r.id===preview)||current,stats,entries,awards,bit);
      case 'awards':return milestonesPage(awards,bit,j,entries);
      case 'labs':
      case 'assignments':return '<h2>'+(tab()==='labs'?'Labs & projects':'Assignments & rewards')+'</h2>'+'<button class="jb" data-unlocked-moves>Preview unlocked moves</button>'+workCollection(awards,tab());
      case 'challenges':return `<h2>Mastery challenges</h2>${challenges.map(r=>requirements(r,entries.find(e=>e.id===r.id))).join('')}${coverage(entries)}`;
      case 'road':
      case 'tests':return levelTests(next,entries,stats,tab()==='road');
      case 'moves':return collection(bit);
      case 'history':return timeline(stats,awards);
      case 'studio':return studio(draft,earned(),bit);
    }
  }
  let stopSpotlight;
  function render(top=false){
    stopSpotlight?.();
    const main=tab()==='room'&&!mode;
    const parent=tab()==='studio'?'moves':['moves','history','challenges','assignments','labs'].includes(tab())?'awards':'room';
    const back=parent==='moves'?'Moves & abilities':parent==='awards'?'Achievements':'Bit’s Journey';
    if(!main||rankOf(j.wins).id===preview)preview='';
    if(preview)bit.dataset.preview=preview;
    else delete bit.dataset.preview;
    const groupState=new Map();
    if(!top)for(const d of root.querySelectorAll('details[data-group]'))groupState.set(d.dataset.group,d.open);
    const expanded=top?[]:[...root.querySelectorAll('[data-track] details[open]')].map(d=>d.closest('[data-track]').dataset.track);
    root.innerHTML=`${main?'':'<nav><a href="#'+parent+'">← '+back+'</a></nav>'}
      <div id="jmessage" role="status"></div>
      ${loaded?page():'<p data-loading>Opening your private journey…</p>'}
      ${!user?'<p class="jguest"><a href="'+sitePath('/account/')+'">Sign in</a> to save progress and take tests.</p>':!loaded?btn('refresh','Retry'):''}`;
    stopSpotlight=animateSpotlight(root,bit);
    for(const [id,open] of groupState){
      const group=root.querySelector('details[data-group="'+id+'"]');
      if(group)group.open=open;
    }
    for(const course of expanded){
      const panel=root.querySelector('[data-track="'+course+'"] details');
      if(panel)panel.open=true;
    }
    // A flight measured on the previous screen cannot land in the new layout.
    if(top){bit.settle();window.scrollTo({top:0,behavior:'instant'})}
    bit.position();bit.request();
  }
  function go(key){
    mode='';
    if(tab()===key)render(true);
    else location.hash=key;
  }
  addEventListener('hashchange',()=>{mode='';if(tab()==='room'&&bit.drop)bit.restorePin(null);render(true)});
  function ceremony(a){
    mode='ceremony';attempt=a;render(true);
    const win=j.wins[a.rule];
    const custom=routineFor(win.from?['evolution','test','default']:['test','award','default'],awards);
    const outfit=win.gift?[win.gift]:[];
    const plan=custom?{...custom,steps:['transform',...custom.steps]}:
      {steps:['transform',...win.moves],effect:'Aurora',wear:outfit};
    perform(bit,{...plan,from:win.from||bit.dataset.stage,rank:win.from?a.rule:bit.dataset.stage},rule(a.rule).name+' · '+a.score+'%',()=>bit.react('lecture'));
  }
  async function execute(job){
    if(busy)return;
    busy=true;
    try{await job()}catch(err){root.querySelector('[data-loading]')?.remove();message(err.message,true)}
    finally{busy=false}
  }
  async function refresh(){
    if(!user)return;
    await journey();loaded=true;render();
  }
  function checkDraft(){
    if(!validPreset(j,{...draft,name:'Draft'},earned()))throw Error('Choose 1–8 unlocked moves and up to five accessories in different slots.');
  }
  function readDraft(){
    const form=root.querySelector('#studio');
    if(!form)return;
    const values=new FormData(form);
    draft.name=String(values.get('name'));draft.effect=String(values.get('effect'));draft.wear=values.getAll('wear').map(String);
  }
  async function submit(op){
    const a=j.active;
    const form=root.querySelector('#level');
    const values=new FormData(form);
    await journey(op,{id:a.id,answers:a.questions.map((_,i)=>values.get('q'+i)||''),reflection:values.get('reflection'),evidence:values.getAll('evidence')});
    if(op==='save'){go('tests');return}
    attempt=j.attempts.find(t=>t.id===a.id);
    if(attempt.passed)ceremony(attempt);
    else{mode='review';render(true);bit.react('hug')}
  }
  root.onsubmit=e=>{
    e.preventDefault();
    const form=e.target;
    execute(async()=>{
      if(form.id==='level')return submit('submit');
      if(form.id==='studio'){
        readDraft();checkDraft();
        await journey('preset',{preset:draft});draft=initial();
        render();message('Routine saved. Choose where it plays below.');
      }else{
        await journey('note',{note:form.elements.note.value});
        render();message('Reflection saved.');
      }
    });
  };
  root.onchange=e=>{
    const field=e.target;
    readDraft();
    if(field.name==='wear'){
      const gear=unlockedGear(j,earned());
      const slot=id=>{
        const s=gear.find(item=>item.id===id)?.slot;
        return s==='signal'?'head':s;
      };
      if(field.checked)draft.wear=draft.wear.filter(k=>k===field.value||slot(k)!==slot(field.value));
      if(draft.wear.length>5){draft.wear=draft.wear.filter(k=>k!==field.value);message('Remove an accessory to free a slot.',true)}
      for(const input of root.querySelectorAll('[name=wear]'))input.checked=draft.wear.includes(input.value);
      field.closest('details').querySelector('summary').textContent='Accessories · '+draft.wear.length+' / 5';
    }
    if(field.dataset.event)execute(async()=>{
      try{await journey('bind',{event:field.dataset.event,id:field.value});message('Celebration updated.')}
      catch(err){render();throw err}
    });
  };
  root.onclick=e=>{
    const section=e.target.closest('nav a');
    if(section&&mode&&section.hash===location.hash){
      e.preventDefault();
      if(mode!=='exam'||confirm('Leave without saving your latest changes? Use Save & exit to keep them.'))go(tab());
      return;
    }
    if(section&&mode==='exam'&&!confirm('Leave without saving your latest changes? Use Save & exit to keep them.')){
      e.preventDefault();return;
    }
    const button=e.target.closest('[data-do]');
    if(!button)return;
    const {do:action,id}=button.dataset;
    const i=Number(id);
    const result=j.attempts.find(a=>a.id===id);
    readDraft();
    execute(async()=>{
      switch(action){
        case 'refresh':if(mode!=='exam'){await refresh();message('Journey refreshed.')}else message('Save your attempt before refreshing.');return;
        case 'rank':{
          preview=id;
          if(bit.hasAttribute('data-side'))window.scrollTo(0,0);
          if(bit.drop)bit.restorePin(null);
          render();
          root.querySelector('[data-do=rank][data-id="'+id+'"]').focus({preventScroll:true});
          bit.react('bounce',740,true);
          return;
        }
        case 'showChallenge':{
          const r=rule(id);
          previewMoves(bit,{steps:r.moves,wear:r.gift?[r.gift]:[],effect:'Pixels'},r.name+' · Preview');
          return;
        }
        case 'rankShow':{
          const rank=stages.find(r=>r.id===id);
          previewMoves(bit,{steps:rank.moves,wear:[rank.gift],rank:id,effect:'Aurora'},rank.name+' · Preview');
          return;
        }
        case 'go':go(id);return;
        case 'wardrobe':wardrobe(awards,bit,wear);return;
        case 'start':await journey('start',{id});mode='exam';render(true);return;
        case 'resume':mode='exam';render(true);return;
        case 'save':await submit('save');return;
        case 'discard':if(confirm('Discard this unfinished attempt?')){await journey('discard',{id:j.active.id});go('tests')}return;
        case 'review':attempt=result;mode='review';render(true);return;
        case 'replay':ceremony(result);return;
        case 'preview':previewMoves(bit,{steps:[id],wear:(bit.dataset.wear||'').split(' ').filter(Boolean),effect:'Sparkles'},moves[id]+' · Preview');return;
        case 'favorite':await journey(action,{id});break;
        case 'add':if(draft.steps.length<8)draft.steps.push(root.querySelector('#pick').value);break;
        case 'cut':draft.steps.splice(i,1);break;
        case 'up':case 'down':draft.steps.splice(i+(action==='up'?-1:1),0,draft.steps.splice(i,1)[0]);break;
        case 'random':{
          const choices=Object.keys(moves).filter(k=>allowed(j,k));
          draft.steps=Array.from({length:5},()=>choices.splice(Math.floor(Math.random()*choices.length),1)[0]);break;
        }
        case 'copy':draft=structuredClone(preset(id));draft.name='';break;
        case 'play':perform(bit,preset(id),preset(id).name);return;
        case 'try':checkDraft();previewMoves(bit,draft,draft.name||'Studio preview');return;
        case 'remove':if(confirm('Delete this routine and its event assignments?'))await journey('remove',{id});break;
      }
      render();
    });
  };
  events.addEventListener('change',()=>{if(loaded&&!busy&&!mode&&['awards','assignments','labs','room','road','tests','challenges'].includes(tab()))render()});
  addEventListener('focus',()=>{if(!mode&&tab()!=='history'&&tab()!=='studio')execute(refresh)});
  render();
  await execute(refresh);
}
