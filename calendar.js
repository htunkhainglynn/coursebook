import { addDays, dayInfo, dayKey, localTime } from './activity.js';

const dateText=new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const monthText=new Intl.DateTimeFormat('en-US',{month:'short',timeZone:'UTC'});
const statusText={active:'Studied',inactive:'No activity',rest:'Rest day',missed:'Missed study day',future:'Future'};
const kindText={lecture:'Lecture',labs:'Lab',assignments:'Assignment',readings:'Reading',papers:'Paper',independent:'Independent study',debugging:'Debugging'};
const dayLabel=date=>dateText.format(new Date(date+'T00:00Z'));
const weekday=date=>new Date(date+'T00:00Z').getUTCDay();
function duration(ms) {
  if (ms===0) return '0 min';
  if (ms<1000) return '<1 sec';
  const hours=Math.floor(ms/3600000),minutes=Math.floor(ms/60000)%60,seconds=Math.floor(ms/1000)%60;
  return [hours && hours+' hr',minutes && minutes+' min',seconds && seconds+' sec'].filter(Boolean).join(' ');
}
function node(tag,className='',text='') {
  const el=document.createElement(tag);
  if (className) el.className=className;
  el.textContent=text;
  return el;
}
function button(className,text,label) {
  const el=node('button',className,text);
  el.type='button';
  el.setAttribute('aria-label',label);
  return el;
}
function timeRange(session,date,zone) {
  const spans=session.spans.filter(([a,b])=>dayKey(a,zone)<=date && dayKey(b-1,zone)>=date);
  if (!spans.length) return '';
  const start=Math.min(...spans.map(([a])=>a)),end=Math.max(...spans.map(([,b])=>b));
  const from=dayKey(start,zone)<date?'00:00':localTime(start,zone);
  const to=dayKey(end,zone)>date?'24:00':localTime(end,zone);
  return from+'–'+to+(spans.length>1?' · '+spans.length+' intervals':'');
}

function showDetail(panel,day,stats,names,edit) {
  const headline=node('div','cal-day-head');
  const summary=node('p','cal-total',duration(day.ms)+' · '+statusText[day.status]);
  headline.append(node('h3','',dayLabel(day.date)),summary);
  panel.replaceChildren(headline);
  const courses=new Set([...day.sessions,...day.completions].map(row=>row.course));
  if (!courses.size) {
    const empty={
      future:'This day is still ahead.',
      rest:'A planned day off. Your streak is safe.',
      missed:'No study time or completions were recorded for this scheduled day.'
    };
    panel.append(node('p','cal-empty',empty[day.status]||'No sessions or completions recorded for this day.'));
    return;
  }
  for (const course of courses) {
    const sessions=day.sessions.filter(item=>item.course===course);
    const done=day.completions.filter(item=>item.course===course);
    const list=node('ul','cal-rows');
    panel.append(node('h4','cal-course',names[course]||course),list);
    for (const record of [...sessions,...done]) {
      const kind=kindText[record.kind]||'Study';
      const title=record.title||kind;
      const row=node('li'),body=node('div');
      const completed=done.includes(record);
      const when=completed?'Completed at '+localTime(record.at,stats.zone):timeRange(record,day.date,stats.zone);
      body.append(node('span','',title),node('small','',(kind===title?'':kind+' · ')+when));
      row.append(body);
      if (!completed) {
        row.append(node('span','cal-duration',record.ms?duration(record.ms):'Overlap · 0 min'));
        const editButton=button('cal-edit','Edit','Edit session for '+title);
        editButton.onclick=()=>edit(record.id);
        row.append(editButton);
      }
      list.append(row);
    }
  }
}

function legend(thresholds) {
  const legend=node('div','cal-legend');
  function item(cls,label) {
    const key=node('span'),swatch=node('i','cal-cell '+cls);
    swatch.setAttribute('aria-hidden','true');
    key.append(swatch,label);
    legend.append(key);
  }
  item('cal-0','Inactive');
  thresholds.forEach((t,i)=>item('cal-'+(i+1),(i?thresholds[i-1]+1:1)+'–'+t+' min'));
  item('cal-4','Over '+thresholds.at(-1)+' min');
  item('cal-active cal-0','Completion only');
  item('cal-missed','Missed');
  item('cal-rest','Rest');
  item('cal-future','Future');
  return legend;
}

// Dates are civil YYYY-MM-DD values. Only the shared activity model converts actual times.
export function renderCalendar(el,stats,courseNames,edit) {
  const oldScroller=el.querySelector('.cal-scroll');
  const scrollLeft=oldScroller?.scrollLeft;
  const wasFocused=el.querySelector('.cal-day:focus');
  const selected=el.dataset.date||stats.today;
  const current=Number(stats.today.slice(0,4));
  const year=Number(el.dataset.year||selected.slice(0,4));
  const start=year+'-01-01',last=year+'-12-31';
  const days=weekday(start)+(Date.parse(last)-Date.parse(start))/86400000+1;
  const weeks=Math.ceil(days/7);
  const header=node('div','cal-head');
  const years=node('select','cal-year');
  years.setAttribute('aria-label','Study calendar year');
  const first=Math.min(current-4,year,Number(stats.since.slice(0,4)),...Object.keys(stats.days).map(date=>Number(date.slice(0,4))));
  for (let y=Math.max(current,year);y>=first;y--) years.append(new Option(String(y),String(y)));
  years.value=String(year);
  years.onchange=()=>{
    const next=years.value;
    el.dataset.year=next;
    el.dataset.date=Number(next)===current?stats.today:next+'-01-01';
    renderCalendar(el,stats,courseNames,edit);
    el.querySelector('.cal-year').focus({preventScroll:true});
  };
  header.append(node('h2','section-title','Study calendar'),years);
  const chart=node('div','cal-chart'),scroll=node('div','cal-scroll'),grid=node('div','cal-grid');
  grid.style.setProperty('--cal-weeks',String(weeks));
  grid.setAttribute('role','group');
  grid.setAttribute('aria-label','Study days. Use up and down for days, left and right for weeks.');
  const tip=node('span','cal-tip');
  tip.hidden=true;
  tip.setAttribute('role','tooltip');
  const panel=node('div','cal-detail');
  panel.setAttribute('aria-live','polite');
  const cells=new Map();
  for (const [index,label] of ['','','Mon','','Wed','','Fri',''].entries()) {
    const tag=node('span','cal-weekday',label);
    tag.style.gridArea=(index+1)+' / 1';
    tag.setAttribute('aria-hidden','true');
    grid.append(tag);
  }
  const offset=weekday(start);
  for (let date=start,i=offset;date<=last;date=addDays(date,1),i++) {
    const day=dayInfo(stats,date);
    const col=Math.floor(i/7)+2;
    if(date.endsWith('-01')) {
      const label=node('span','cal-month',monthText.format(new Date(date+'T00:00Z')));
      label.style.gridArea='1 / '+col+' / 2 / span 3';
      grid.append(label);
    }
    const label=[dayLabel(date),duration(day.ms),statusText[day.status]].join(' · ');
    const cell=button('cal-day cal-cell cal-'+day.level+' cal-'+day.status,'',label);
    cell.dataset.date=date;
    cell.tabIndex=-1;
    cell.style.gridArea=String(i%7+2)+' / '+col;
    if (date===stats.today) cell.setAttribute('aria-current','date');
    cells.set(date,cell);
    grid.append(cell);
  }
  scroll.append(grid);
  chart.append(scroll,tip);
  el.classList.add('study-calendar');
  el.replaceChildren(header,chart,legend(stats.thresholds),panel);
  function select(date,moveFocus=false) {
    const cell=cells.get(date);
    if (!cell) return;
    const previous=cells.get(el.dataset.date);
    if (previous) {
      previous.tabIndex=-1;
      previous.removeAttribute('aria-pressed');
    }
    el.dataset.date=date;
    el.dataset.year=String(year);
    cell.tabIndex=0;
    cell.setAttribute('aria-pressed','true');
    showDetail(panel,dayInfo(stats,date),stats,courseNames,edit);
    const left=cell.offsetLeft;
    if (left<scroll.scrollLeft+40 || left+cell.offsetWidth>=scroll.scrollLeft+scroll.clientWidth)
      scroll.scrollLeft=Math.max(0,left-scroll.clientWidth/2);
    if (moveFocus) cell.focus({preventScroll:true});
  }
  grid.onclick=event=>{
    const cell=event.target.closest('.cal-day');
    if (cell) select(cell.dataset.date);
  };
  grid.onkeydown=event=>{
    const date=event.target.dataset.date;
    if (!date) return;
    if (event.key==='Escape') { tip.hidden=true; return; }
    const step={ArrowRight:7,ArrowLeft:-7,ArrowDown:1,ArrowUp:-1};
    if (Object.hasOwn(step,event.key)) {
      event.preventDefault();
      select(addDays(date,step[event.key]),true);
    } else if (event.key==='Home'||event.key==='End') {
      event.preventDefault();
      select(event.key==='Home'?start:last,true);
    }
  };
  function showTip(event) {
    const cell=event.target.closest('.cal-day');
    if (!cell) return;
    tip.textContent=cell.getAttribute('aria-label');
    tip.hidden=false;
    const x=cell.offsetLeft-scroll.scrollLeft+(cell.offsetWidth-tip.offsetWidth)/2;
    tip.style.left=Math.max(0,Math.min(x,chart.clientWidth-tip.offsetWidth))+'px';
    tip.style.top=cell.offsetTop-7+'px';
  }
  grid.onpointerover=showTip;
  grid.addEventListener('focusin',showTip);
  function hideTip() { tip.hidden=true; }
  grid.addEventListener('focusout',hideTip);
  grid.onpointerout=scroll.onscroll=hideTip;
  if (scrollLeft!==undefined && Number(oldScroller.dataset.year)===year) scroll.scrollLeft=scrollLeft;
  scroll.dataset.year=String(year);
  select(selected,Boolean(wasFocused));
}
