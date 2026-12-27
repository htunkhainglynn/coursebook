import {data,write} from './store.js';
import {dayKey,addDays} from './activity.js';
import {cardsFor,rateCard,reviewQueue,weekReport,intervals} from './learning.js';
import {sitePath} from './paths.js';
import {tasks,names,h,$,minutes} from './timer.js';

const dateLabel=date=>new Date(date+'T12:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
const count=(n,label)=>n+' '+label+(n===1?'':'s');
const queue=()=>reviewQueue(tasks,data,dayKey(Date.now(),data.settings.zone));
function sheet(title){
  const dialog=document.createElement('dialog');
  dialog.className='study-modal practice';
  dialog.setAttribute('aria-label',title);
  dialog.innerHTML=`<div class="study-heading"><h2>${title}</h2><button class="plain" data-close>Close</button></div><div class="practice-body"></div>`;
  $('[data-close]',dialog).onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

async function practice(cards,onClose){
  if(!cards.length)return;
  const dialog=sheet('Quick recall');
  if(onClose)dialog.addEventListener('close',onClose,{once:true});
  const body=$('.practice-body',dialog);
  body.textContent='Loading questions…';
  let bank;
  try{bank=(await import('./questions.js')).questions}
  catch{body.textContent='Questions could not load. Reconnect and open Quick recall again.';return}
  if(!dialog.open)return;
  let position=0,known=0;
  function show(){
    if(position===cards.length){
      const upcoming=cards.map(card=>data.recall[card.id]?.due).filter(Boolean).sort();
      const remaining=queue().due;
      body.innerHTML=`<p class="study-kicker">Round complete</p>
        <h3 tabindex="-1">${known} of ${position} recalled</h3>
        <p>${upcoming.length?'Next review on '+dateLabel(upcoming[0])+'.':'You finished the review schedule for this set.'}
        ${known<position?'The tricky ones come back tomorrow.':''}</p>
        <div class="tools"><button class="action" data-done>Done</button>${remaining.length?'<button class="plain" data-more>Review next set</button>':''}</div>`;
      $('[data-done]',body).onclick=()=>dialog.close();
      if(remaining.length)$('[data-more]',body).onclick=()=>{dialog.close();practice(remaining.slice(0,10))};
    }else{
      const card=cards[position];
      const {item,id,index}=card;
      const [prompt,answer]=bank[item.task][index];
      const today=dayKey(Date.now(),data.settings.zone);
      const last=data.recall[id];
      const good=rateCard(id,last,today,true);
      body.innerHTML=`<p class="study-kicker">Question ${position+1} of ${cards.length}</p>
        <progress aria-label="Question" max="${cards.length}" value="${position+1}"></progress>
        <p class="study-caption">${h(names[item.course])} · ${h(item.title)}</p>
        <h3 tabindex="-1">${h(prompt)}</h3>
        <textarea rows="2" aria-label="Your answer (optional)" placeholder="Answer from memory or type here…"></textarea>
        <button class="action" data-show>Show answer</button>
        <div hidden data-answer>
          <p class="model-answer" tabindex="-1">${h(answer)}</p>
          <p class="study-caption">How did you do?</p>
          <div class="ratings"><button data-grade="again">Review again<small>Tomorrow</small></button>
            <button data-grade="yes">Got it<small>${good.due?dateLabel(good.due):'Complete'}</small></button></div>
        </div>`;
      const reveal=$('[data-show]',body);
      reveal.onclick=()=>{
        reveal.hidden=true;
        $('[data-answer]',body).hidden=false;
        $('.model-answer',body).focus();
      };
      body.querySelectorAll('[data-grade]').forEach(button=>button.onclick=()=>{
        const yes=button.dataset.grade==='yes';
        const previous=data.recall[id];
        const next=rateCard(id,previous,dayKey(Date.now(),data.settings.zone),yes);
        if(next!==previous)write('recall',next);
        if(yes)known++;
        position++;
        show();
      });
    }
    dialog.scrollTop=0;
    $('h3',body).focus({preventScroll:true});
  }
  show();
}
export function quickRecall(item,onClose=null){
  const cards=cardsFor(item);
  const fresh=cards.filter(c=>!data.recall[c.id]||data.recall[c.id].deleted);
  practice(fresh.length?fresh:cards,onClose);
}
function reviews(){
  const {due,fresh,later,learned}=queue();
  const today=dayKey(Date.now(),data.settings.zone);
  const dialog=sheet('Spaced repetition');
  const body=$('.practice-body',dialog);
  const groups=new Map();
  for(const c of [...due,...fresh,...later]){
    if(!groups.has(c.item))groups.set(c.item,[]);
    groups.get(c.item).push(c);
  }
  const start=due.length?due.slice(0,10):fresh.slice(0,3);
  body.innerHTML=`<p class="study-kicker">${due.length} due · ${fresh.length} new · ${learned} mastered</p>
    <p>Review after ${intervals.slice(0,3).join(', ')} and 14 days. Choose “Review again” to restart a question tomorrow.</p>
    ${start.length?`<button class="action" data-review>${due.length?'Review':'Try'} ${count(start.length,'question')}</button>`:''}
    ${!groups.size?`<p class="study-caption">${learned?'All caught up.':'Complete a lecture to add its questions here.'}</p>`:''}
    <div class="practice-list">${[...groups].map(([item,cards])=>{
      const first=data.recall[cards[0].id];
      const caption=!first||first.deleted?'New':first.due<=today?'Due now':'Next · '+dateLabel(first.due);
      return `<button data-set="${h(item.task)}"><small>${h(names[item.course])} · ${caption}</small>${h(item.title)} <span aria-hidden="true">→</span></button>`;
    }).join('')}</div>`;
  const begin=cards=>{dialog.close();practice(cards)};
  if(start.length)$('[data-review]',body).onclick=()=>begin(start);
  body.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>begin(groups.get(tasks[b.dataset.set])));
}

function retrospective(stats,next){
  const dialog=sheet('Weekly retrospective');
  const body=$('.practice-body',dialog);
  const earliest=Object.keys(stats.days).sort()[0]||stats.today;
  function show(start){
    const end=addDays(start,6);
    const report=weekReport(stats,start);
    const last=weekReport(stats,addDays(start,-7));
    const delta=Math.round((report.ms-last.ms)/60000);
    const due=queue().due;
    const focus=due[0]?.item||next;
    const topic=t=>{
      const title=`${h(t.title)}<small>${h(names[t.course])}</small>`;
      const item=tasks[t.task||t.id];
      if(item?.kind!=='lecture'||!data.completions[item.task]?.done)return `<li>${title}</li>`;
      return `<li><button data-topic="${h(item.task)}"><span>${title}</span><b>Quick recall →</b></button></li>`;
    };
    body.innerHTML=`<div class="week-nav">
      <button aria-label="Previous week" ${start<=earliest?'disabled':''}>←</button>
      <strong aria-live="polite">${dateLabel(start)} – ${dateLabel(end)}, ${end.slice(0,4)}</strong>
      <button aria-label="Next week" ${start>=stats.weekStart?'disabled':''}>→</button></div>
      <div class="week-stats"><b>${minutes(report.ms)}<small>Study time</small></b><b>${report.active}/7<small>Active days</small></b>
      <b>${report.lectures}<small>Lectures</small></b><b>${report.labs}<small>Labs</small></b></div>
      <p class="study-caption">${delta?Math.abs(delta)+' min '+(delta>0?'more':'less')+' than the previous week.':'Same study time as the previous week.'}</p>
      <h3>What you studied</h3>
      ${!report.topics.length?'<p class="study-caption">No saved activity for this week.</p>':''}
      <ul class="week-topics">${report.topics.map(topic).join('')}</ul>
      <h3>Next up</h3>
      ${focus?`<p>${due.length?'Review':'Continue with'} <a href="${h(sitePath(focus.url))}">${h(focus.title)}</a>.</p>`:'<p>All study items are complete!</p>'}
      ${due.length?'<button class="plain" data-review>Review due questions</button>':''}`;
    body.querySelectorAll('[data-topic]').forEach(btn=>btn.onclick=()=>{
      quickRecall(tasks[btn.dataset.topic],()=>{
        if(!dialog.open)return;
        const top=dialog.scrollTop;
        const listTop=$('.week-topics',body).scrollTop;
        show(start);
        dialog.scrollTop=top;
        $('.week-topics',body).scrollTop=listTop;
        $('[data-topic="'+btn.dataset.topic+'"]',dialog)?.focus({preventScroll:true});
      });
    });
    const [prev,forward]=body.querySelectorAll('.week-nav button');
    prev.onclick=()=>show(addDays(start,-7));
    forward.onclick=()=>show(addDays(start,7));
    if(due.length)$('[data-review]',body).onclick=()=>{dialog.close();practice(due.slice(0,10))};
    dialog.scrollTop=0;
  }
  show(stats.weekStart);
}

// Small pixel drawings for the study shelf and Bit’s wardrobe.
const glyphs={
  recall:'..######../.##....##./##......##/##..##..##/##...##.##/##..##..##/.##....##./..######../....##..../...####...',
  week:'..#....#../##########/#........#/##########/#........#/#.#.#.##.#/#........#/#.###.#..#/#........#/##########',
  glasses:'........../........../#........#/####..####/#..####..#/#..#..#..#/.##....##./........../........../..........',
  hoodie:'...####.../..######../.##....##./.##....##./..######../.########./###.##.###/###.##.###/#.######.#/..######..',
  phones:'...####.../.##....##./.#......#./#........#/###....###/###....###/###....###/###....###/.##....##./..........',
  cap:'........../....##..../..######../##########/..######.#/....##...#/..#....#.#/..######.#/...####..#/..........',
  crown:'........../....##..../#...##...#/##.####.##/##########/###.##.###/.########./.########./........../.########.'
};
function pixel(key){
  const path=glyphs[key].split('/').map((row,y)=>[...row].map((c,x)=>c==='#'?`M${x} ${y}h1v1h-1z`:'').join('')).join('');
  return `<svg aria-hidden="true" viewBox="0 0 10 10" shape-rendering="crispEdges"><path fill="currentColor" d="${path}"/></svg>`;
}
export function wardrobe(awards,bit,wear){
  const dialog=sheet('Nerdy achievements');
  const body=$('.practice-body',dialog);
  body.innerHTML=`<p class="study-caption">Select an unlocked accessory for Bit. Select it again to take it off.</p>
    <div class="trophies">${awards.map(a=>`<button data-wear="${a.id}" ${a.earned?'':'disabled'}>
      <span class="pixel">${pixel(a.id)}</span>
      <span>${a.name}<small>${a.goal}</small></span>
      <span>${a.earned?a.wear:'Locked'}</span></button>`).join('')}</div>
    <p class="study-caption" role="status"></p>
    <p class="study-caption">Double-click Bit for a backflip, or drag Bit quickly from side to side for a surprise.</p>`;
  const buttons=body.querySelectorAll('button:enabled');
  const mark=()=>buttons.forEach(b=>b.setAttribute('aria-pressed',String(bit.dataset.wear===b.dataset.wear)));
  mark();
  buttons.forEach(b=>b.onclick=()=>{
    const id=b.dataset.wear===bit.dataset.wear?'':b.dataset.wear;
    wear(id);mark();
    $('[role=status]',body).textContent=id?'Bit is wearing '+b.lastElementChild.textContent.toLowerCase()+'.':'Back to Bit’s original look.';
  });
}

export function studyShelf(el,stats,next,awards,bit,wear){
  const {due,fresh,later}=queue();
  const summary=due.length?count(due.length,'question')+' due':fresh.length?count(fresh.length,'new question'):
    later.length?'Next review · '+dateLabel(data.recall[later[0].id].due):'No reviews due';
  const tile=(icon,title,detail)=>`<button><span class="pixel">${pixel(icon)}</span><span>${title}<small>${detail}</small></span></button>`;
  el.innerHTML=tile('recall','Quick recall',summary)+tile('week','Weekly retrospective',dateLabel(stats.weekStart)+' – '+dateLabel(addDays(stats.weekStart,6)))+
    tile('crown','Nerdy achievements',awards.filter(a=>a.earned).length+' of 5 unlocked');
  const [recall,week,badges]=el.querySelectorAll('button');
  recall.onclick=reviews;
  week.onclick=()=>retrospective(stats,next);
  badges.onclick=()=>wardrobe(awards,bit,wear);
}
