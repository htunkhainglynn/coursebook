import {growth,milestones} from './growth.js';
import {challenges,gifts,moves,allowed,owner} from './journey-rules.js';
import {portrait,workTotals} from './rewards.js';
import {items} from './awards.js';
import {h,courses} from './timer.js';
import {sitePath} from './paths.js';

const sections=[
  {name:'First steps',note:'First lab, lecture, reading and paper',image:'hello',ids:['safe','hello','manual','accepted']},
  {name:'Practice & consistency',note:'Lab milestones and study streaks',image:'cache',ids:['stack','passed','cache']},
  {name:'Course completion',note:'Six courses and two final milestones',image:'turing',ids:['shell','bare','root','packet','query','consensus','turing','missing-bit']}
];
const links={
  safe:['/labs/','Choose a lab'],hello:['/','Find a lecture'],manual:['/readings/','Find a reading'],
  accepted:['/papers/','Find a paper'],stack:['/labs/','Choose a lab'],passed:['#labs','View lab progress'],
  cache:['/dashboard/','Open My study'],turing:['/','View courses'],'missing-bit':['/','View courses']
};
const artwork={
  labs:'M9 3h6m-5 0v7l-6 9a1.4 1.4 0 0 0 1.2 2h13.6a1.4 1.4 0 0 0 1.2-2l-6-9V3M7 15h10',
  assignments:'M9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3M9 3h6v4H9zM9 14l2 2 4-5',
  wardrobe:'M10 8a2.2 2.2 0 1 1 2 2.2V12l9 5v2H3v-2l9-5',
  play:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M10 8.5l5 3.5-5 3.5z',
  arrow:'M9 6l6 6-6 6',spark:'M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4Z'
};
const icon=id=>`<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${artwork[id]}"/></svg>`;
const arrow=icon('arrow');
const when=at=>at?new Date(at).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'';

function milestone(a){
  const course=courses.find(c=>c.id===a.metric);
  const [path,action]=links[a.id]||[course.url,'Open course'];
  const note=a.id==='safe'?'Complete your first lab to give Bit an extra growth boost.':a.description+'.';
  return {...a,title:milestones[a.id],note,action,url:path.startsWith('#')?path:sitePath(path),
    image:a.id,preview:`data-reward="${a.id}"`};
}
function challenge(r,entry,win,bit){
  const progress=entry.eligible?'Ready for the test':entry.checks.filter(c=>c.value>=c.goal).length+' / '+entry.checks.length+' prerequisites';
  return {id:r.id,title:r.name.split(' · ')[0],wear:r.moves.map(id=>moves[id]).join(' + '),
    earned:!!win,at:win?.at,image:r.gift||r.id,preview:`data-do="showChallenge" data-id="${r.id}" ${bit.moving?'':'disabled'}`,
    action:entry.eligible?'View test':'View requirements',url:'#challenges',note:'Pass the '+r.name.split(' · ')[0]+' mastery test.',progress,
    gift:gifts.find(g=>g.id===r.gift),eligible:entry.eligible};
}

function spotlight(next){
  const title=next?.wear||'Every milestone earned';
  const piece=next?.image||'missing-bit';
  return `<section class="award-spot">
    <div><div class="spot-label">${icon('spark')}${next?'Next reward':'All complete'}</div>
      <h3>${h(title)}</h3>
      <p>${next?h(next.note)+(next.goal>1?' '+next.progress+' complete.':''):'Bit has grown through every milestone. Replay your favorite moves.'}</p>
      ${next?`<a class="action" href="${h(next.url)}">${next.action} ${arrow}</a>`:'<button class="action" data-unlocked-moves>Celebrate</button>'}
    </div>
    <div class="spot-bit" aria-hidden="true">
      ${portrait(piece)}
      <canvas hidden data-piece="${piece}"></canvas>
    </div>
  </section>`;
}

// Show the next reward without changing Bit’s equipped outfit or opening a viewer.
export function animateSpotlight(root,bit){
  const canvas=root.querySelector('.spot-bit canvas');
  if(!canvas)return;
  const still=canvas.previousElementSibling;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let draw,frame,visible=false,start,last;
  function tick(now){
    if(!bit.moving){update();return}
    if(!last||now-last>=32){
      start??=now;
      last=now;
      const t=(now-start)/1000,cycle=t%14;
      let pose='',phase=0;
      if(cycle<1.6){pose='wave';phase=cycle/1.6}
      else if(cycle>=4&&cycle<6.4){pose='spin';phase=(cycle-4)/2.4}
      else if(cycle>=10&&cycle<11){pose='wink';phase=cycle-10}
      draw(t,'idle',0,0,false,0,0,pose,phase,0,canvas.dataset.piece,false,null);
      if(canvas.hidden){canvas.hidden=false;still.hidden=true}
    }
    frame=requestAnimationFrame(tick);
  }
  function update(){
    cancelAnimationFrame(frame);
    if(visible&&bit.moving&&draw&&canvas.isConnected)frame=requestAnimationFrame(tick);
    else if(!bit.moving){canvas.hidden=true;still.hidden=false}
  }
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()});
  observer.observe(canvas.parentElement);
  document.addEventListener('visibilitychange',update);
  motion.addEventListener('change',update);
  const path='./bit-flight.js';
  import(path).then(({model})=>{
    if(!canvas.isConnected)return;
    draw=model(canvas);
    update();
  }).catch(()=>{ /* Keep the reward portrait when 3D is unavailable. */ });
  return ()=>{
    observer.disconnect();
    document.removeEventListener('visibilitychange',update);
    motion.removeEventListener('change',update);
    cancelAnimationFrame(frame);
    draw?.dispose();
  };
}

function group(name,note,image,items){
  const count=items.filter(a=>a.earned).length;
  return `<details class="award-group" data-group="${image}">
    <summary>${portrait(image)}<span><b>${name}</b><small>${note}</small></span>
      <span class="award-score">${count===items.length?'✓ ':''}${count} / ${items.length}</span>${arrow}</summary>
    ${items.map(a=>`<div class="jbadge">
      <div>${a.earned?`<b>${a.title}</b><small class="earned">✓ Earned ${when(a.at)}</small>`:
        `<a href="${h(a.url)}">${a.title} ↗</a><small>${a.progress}</small>`}</div>
      ${arrow}
      <div><button ${a.preview} aria-label="Preview ${h(a.wear)}">${portrait(a.image)}<span>${h(a.wear)}</span></button>
        ${a.gift?`<button data-reward="${a.gift.id}">${a.gift.wear} · 360°</button>`:''}</div>
    </div>`).join('')}
    ${image==='diadem'?'<a class="memories" href="#challenges">View mastery tests →</a>':''}
  </details>`;
}

function coursework(kind,title){
  const {count,total}=workTotals(kind);
  return `<a class="reward-line" href="#${kind}">${icon(kind)}<span>${title}<small>${count} of ${total} complete</small></span>${arrow}</a>`;
}

export function milestonesPage(awards,bit,j,entries){
  const {count}=growth(awards,j.wins);
  const total=Object.keys(milestones).length+challenges.length;
  const badges=sections.map(s=>s.ids.map(id=>milestone(awards.find(a=>a.id===id))));
  const tests=challenges.map(r=>challenge(r,entries.find(e=>e.id===r.id),j.wins[r.id],bit));
  // Start with one-step goals, then favor the closest unfinished milestone.
  const next=badges[0].find(a=>!a.earned)||tests.find(t=>!t.earned&&t.eligible)||
    badges.slice(1).flat().filter(a=>!a.earned)
    .sort((a,b)=>b.value/b.goal-a.value/a.goal)[0]||tests.find(t=>!t.earned);
  const recent=[...awards,...tests].filter(a=>a.earned).sort((a,b)=>b.at-a.at).slice(0,4);
  const earned=new Set(awards.filter(a=>a.earned).map(a=>a.id));
  const pieces=items.filter(i=>earned.has(i.parent||i.id)).length+gifts.filter(g=>j.wins[owner(g.id).id]).length;
  const unlocked=Object.keys(moves).filter(id=>allowed(j,id)).length;
  return `<div class="achievement-board">
    <div class="award-heading"><h2>Bit’s achievements</h2>
      <div class="award-count">${count} of ${total} earned<progress aria-label="Milestones earned" value="${count}" max="${total}"></progress></div>
    </div>
    ${spotlight(next)}
    <div class="award-columns">
      <section><h3>Milestones</h3>
        ${sections.map((s,i)=>group(s.name,s.note,s.image,badges[i])).join('')}
        ${group('Mastery challenges','Pass tests to unlock special moves','diadem',tests)}
        <a class="reward-line" href="${sitePath('/map/')}">${icon('spark')}<span>Concept scholar<small>${j.scholar?'✓ Scholar spiral unlocked':'Pass a Teach Bit check to unlock Scholar spiral'}</small></span>${arrow}</a>
        <a class="memories" href="#history">Learning memories →</a>
      </section>
      <section><h3>${recent.length?'Recently earned':'Your rewards'}</h3>
        ${recent.length?`<div class="recent-rewards" role="group" aria-label="Recently earned">${recent.map(a=>`<button ${a.preview||`data-reward="${a.id}"`} title="${h(a.wear)}" aria-label="Preview ${h(a.wear)}">${portrait(a.image||a.id)}</button>`).join('')}</div>`:''}
        <button class="reward-line" data-do="wardrobe">${icon('wardrobe')}<span>Wardrobe<small>${pieces} of ${items.length+gifts.length} pieces unlocked</small></span>${arrow}</button>
        <a class="reward-line" href="#moves">${icon('play')}<span>Moves & abilities<small>${unlocked} available to preview</small></span>${arrow}</a>
        <h3>Coursework rewards</h3>
        ${coursework('labs','Labs & projects')}${coursework('assignments','Assignments')}
      </section>
    </div>
  </div>`;
}
