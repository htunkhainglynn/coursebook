import {room} from './room.js';
import { nextStudy } from './activity.js';
import { renderCalendar } from './calendar.js';
import {sitePath} from './paths.js';
import { data } from './store.js';
import { kinds } from './validate.js';
import { courses,names,tasks,h,$,minutes,edit,planEditor,timeLabel,sum } from './timer.js';

function meter(label,value,max){
  return `<div class="meter"><span>${h(label)}</span><small>${minutes(value)} / ${minutes(max)}</small>
    <progress aria-label="${h(label)}" value="${Math.min(value,max)}" max="${max}"></progress></div>`;
}
export function dashboard(el,s,awards){
  const {settings,completions}=data;
  const sessions=Object.values(data.sessions).filter(r=>!r.deleted).sort((a,b)=>b.spans.at(-1)[1]-a.spans.at(-1)[1]);
  const next=nextStudy(data,s.plans,tasks);
  const started=sessions.length||Object.keys(data.resume).length||Object.values(completions).some(c=>c.done);
  const chart=$('#calendar',el)||document.createElement('div');
  const counts=[['This month',minutes(s.monthMs)],['All time',minutes(s.totalMs)],['Current streak',s.current+' days'],['Longest streak',s.longest+' days'],['Active days',s.activeDays],['Days missed',s.missedDays]];
  const progress=c=>{
    const keys=window['courseTasks'][c.id],done=keys.filter(k=>completions[c.id+':'+k]?.done).length;
    const goal=settings.goals[c.id];
    return `<li><div><a href="${sitePath(c.url)}">${h(c.name)}</a><small>${done} of ${keys.length} complete · ${minutes(s.byCourse[c.id]||0)} studied</small>
      ${goal?meter('Weekly goal',s.weekByCourse[c.id]||0,goal*60000):''}</div><progress aria-label="${h(c.name)} completion" max="${keys.length}" value="${done}"></progress></li>`;
  };
  const entry=r=>`<li><div><a href="${h(sitePath(r.url))}">${h(r.title)}</a><small>${h(names[r.course])} · ${timeLabel(r.spans[0][0])} · ${minutes(sum(r.spans))}</small></div>
    <button class="plain" data-edit="${h(r.id)}">Edit</button></li>`;
  el.innerHTML=`<div class="study-top"><div>
    <p class="study-caption">${new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:settings.zone}).format(Date.now())} · ${h(settings.zone)}</p>
    ${meter('Today',s.todayMs,settings.daily*60000)}${meter('This week',s.weekMs,settings.weekly*60000)}
    <div class="tools"><a class="action" href="${h(sitePath(next?.url||'/'))}">${!next?'Browse courses':started?'Continue learning':'Start learning'}</a></div>
    <p class="study-caption">${next?h(next.title):'Browse all courses'}</p></div>
    <div class="bit-home">
      ${room(s,awards,courses.filter(c=>window['courseTasks'][c.id].every(k=>completions[c.id+':'+k]?.done)).length)}
      <button class="plain bit-return" type="button">Bring Bit home</button>
    </div></div>
    <div id="timer"></div><div id="study-shelf"></div><dl class="study-numbers">${counts.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <div id="chart-slot"></div>
    <div class="study-heading group-head"><h2>Lecture plans</h2><button class="plain" id="new-plan">Plan a lecture</button></div>
    ${s.plans.length?`<ul class="study-list">${s.plans.map(r=>`<li><div><a href="${h(sitePath(r.url))}">${h(r.title)}</a><small>${timeLabel(r.start)} – ${timeLabel(r.end)} · ${r.status}</small></div><button class="plain" data-edit-plan="${h(r.id)}">Edit</button></li>`).join('')}</ul>`:'<p class="study-caption">No lectures planned. Choose a time window for your next lecture.</p>'}
    <div class="study-columns"><section><h2 class="section-title">Course progress</h2><ul class="study-list">${courses.map(progress).join('')}</ul></section>
    <section><h2 class="section-title">Time by activity</h2><ul class="study-list">${Object.entries(kinds).map(([key,label])=>`<li><div>${label}${key in s.completed?`<small>${s.completed[key]} completed</small>`:''}</div><strong>${minutes(s.byKind[key]||0)}</strong></li>`).join('')}</ul></section></div>
    <h2 class="section-title">Study history</h2>
    ${s.recent.length?`<p class="study-caption">Recently studied · ${s.recent.map(id=>h(names[id])).join(' · ')}</p>`:''}
    ${sessions.length?`<ul class="study-list">${sessions.slice(0,8).map(entry).join('')}</ul>${sessions.length>8?`<details><summary>All earlier sessions</summary><ul class="study-list">${sessions.slice(8).map(entry).join('')}</ul></details>`:''}`:'<p class="study-caption">Finish your first timer, watch a lecture or log a session to see your history.</p>'}
    <p class="study-caption">Progress stays in this browser · <a href="${sitePath('/settings/#history-tools')}">Back up history</a></p>`;
  chart.id='calendar';$('#chart-slot').replaceWith(chart);renderCalendar(chart,s,names,edit);
  $('#new-plan').onclick=()=>planEditor();
  el.querySelectorAll('[data-edit-plan]').forEach(b=>b.onclick=()=>planEditor(data.plans[b.dataset.editPlan]));
  el.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>edit(b.dataset.edit));
}
