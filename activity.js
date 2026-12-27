// All durations are milliseconds.
const DEFAULT_ZONE = 'Asia/Yangon';
const DAY = 86400000;
const MINUTE = 60000;
const ALL_DAYS = [0,1,2,3,4,5,6];

let clock, clockZone;
function parts(ms,zone) {
  if (!clock || zone !== clockZone) {
    clock = new Intl.DateTimeFormat('en-CA',{
      timeZone:zone, hourCycle:'h23', year:'numeric', month:'2-digit',
      day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit'
    });
    clockZone = zone;
  }
  const value = {};
  for (const part of clock.formatToParts(ms)) value[part.type]=part.value;
  return value;
}

export function dayKey(ms,zone=DEFAULT_ZONE) {
  const p=parts(ms,zone);
  return p.year+'-'+p.month+'-'+p.day;
}

export function localTime(ms,zone=DEFAULT_ZONE) {
  const p=parts(ms,zone);
  return p.hour+':'+p.minute;
}

export function addDays(date,n) {
  return new Date(Date.parse(date+'T00:00Z')+n*DAY).toISOString().slice(0,10);
}

function wallTime(ms,zone) {
  const p=parts(ms,zone);
  return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);
}

// Try offsets on both sides of a DST transition. Prefer the first occurrence
// of a repeated time and reject nonexistent local times instead of shifting them.
export function localStamp(date,time,zone=DEFAULT_ZONE) {
  const iso=date+'T'+time+(time.length===5?':00':'')+'.000Z';
  const wall=Date.parse(iso);
  if (!Number.isFinite(wall) || new Date(wall).toISOString()!==iso) return NaN;
  for (const sample of [wall-DAY,wall+DAY]) {
    const stamp=wall+sample-wallTime(sample,zone);
    if (wallTime(stamp,zone)===wall) return stamp;
  }
  return NaN;
}

function nextBoundary(start,date,zone) {
  const midnight=localStamp(addDays(date,1),'00:00',zone);
  if (midnight>start) return midnight;
  // A few zones skip midnight, or even a whole date, on an offset change.
  let end=start+2*DAY;
  while (end-start>1) {
    const mid=Math.floor((start+end)/2);
    if (dayKey(mid,zone)===date) start=mid;
    else end=mid;
  }
  return end;
}

export function playbackDelta(previous,current) {
  if (!previous?.playing || !current?.playing || previous.rate!==current.rate || !(current.rate>0)) return 0;
  const elapsed=current.at-previous.at;
  const played=(current.position-previous.position)*1000/current.rate;
  // Only adjacent, advancing samples can substantiate elapsed viewing time.
  if (!(elapsed>0 && elapsed<=5000 && played>0) || Math.abs(played-elapsed)>Math.max(200,elapsed*.15)) return 0;
  return elapsed;
}

const weekday = date=>new Date(date+'T00:00Z').getUTCDay();
const add = (map,key,ms)=>{ map[key]=(map[key]||0)+ms; };
function emptyDay(date) {
  return {date,ms:0,byKind:{},byCourse:{},sessions:[],completions:[]};
}

function describe(stats,day) {
  const date=day.date;
  const rule=stats.schedule.findLast(entry=>entry.date<=date);
  const scheduled=date>=stats.since && (rule?.days || stats.studyDays).includes(weekday(date));
  const active=day.ms>=MINUTE || day.completions.length>0;
  const status=date>stats.today?'future':active?'active':date<stats.since?'inactive':
    !scheduled?'rest':date<stats.today?'missed':'inactive';
  const level=day.ms<MINUTE?0:1+stats.thresholds.filter(limit=>day.ms>limit*MINUTE).length;
  return {...day,status,scheduled,level};
}

export function dayInfo(stats,date) {
  return stats.days[date] || describe(stats,emptyDay(date));
}

function planStatus(plan,now,spans,completion) {
  if (completion?.done && completion.at>0 && completion.at>=plan.start && completion.at<=now) return 'done';
  if (now<plan.start) return 'upcoming';
  let ms=0;
  for (const [start,end] of spans||[]) {
    ms+=Math.max(0,Math.min(end,plan.end)-Math.max(start,plan.start));
    if (ms>=MINUTE) return 'done';
  }
  return now<plan.end?'open':'missed';
}

export function activity(data,now=Date.now()) {
  const settings=data.settings||{};
  const zone=settings.zone||DEFAULT_ZONE;
  const today=dayKey(now,zone);
  const weekStart=addDays(today,-((weekday(today)+6)%7));
  const monthStart=today.slice(0,8)+'01';
  const schedule=(settings.schedule||[]).filter(r=>r && Array.isArray(r.days) && Number.isFinite(r.at))
    .sort((a,b)=>a.at-b.at).map(r=>({date:dayKey(r.at,zone),days:r.days}));
  const stats={
    today,weekStart,monthStart,zone,schedule,studyDays:settings.days||ALL_DAYS,
    since:dayKey(settings.since??now,zone),thresholds:settings.thresholds||[15,30,60],
    todayMs:0,weekMs:0,monthMs:0,totalMs:0,current:0,longest:0,activeDays:0,missedDays:0,
    byCourse:{},byKind:{},weekByCourse:{},recent:[],days:{},plans:[],
    completed:{lecture:0,labs:0,assignments:0,readings:0,papers:0},
    weekCompleted:0,dailyMet:false,weeklyMet:false
  };
  const dayFor=date=>stats.days[date]??=emptyDay(date);
  const lastStudy=new Map();
  const touch=(course,time)=>lastStudy.set(course,Math.max(lastStudy.get(course)||0,time));
  for (const [id,record] of Object.entries(data.completions||{})) {
    const [course,key]=id.split(':');
    const kind=key?.split('-')[0];
    if (!record?.done || record.deleted || !Object.hasOwn(stats.completed,kind) || record.at>now) continue;
    stats.completed[kind]++;
    // A migrated check mark has no known completion date.
    if (!(record.at>0)) continue;
    const date=dayKey(record.at,zone);
    dayFor(date).completions.push({...record,id,course,kind});
    if (date>=weekStart) stats.weekCompleted++;
    touch(course,record.at);
  }

  const intervals=[];
  for (const session of Object.values(data.sessions||{})) {
    if (!session || session.deleted) continue;
    for (const [start,end] of session.spans||[]) {
      if (Number.isFinite(start) && Number.isFinite(end) && start>=0 && start<end && start<now)
        intervals.push({start,end:Math.min(now,end),session});
    }
  }
  // Credit simultaneous minutes once, to the earliest span. Stable ties make
  // offline merges converge even if the two devices received rows in reverse.
  intervals.sort((a,b)=>a.start-b.start || (a.session.id<b.session.id?-1:a.session.id>b.session.id?1:0));
  const credited=new Map();
  const rows=new Map();
  let paidThrough=0;
  for (const {start,end,session} of intervals) {
    const {course,kind,id,task}=session;
    const first=Math.max(start,paidThrough);
    if (first<end) {
      touch(course,end);
      if (task) {
        if (!credited.has(task)) credited.set(task,[]);
        credited.get(task).push([first,end]);
      }
    }
    paidThrough=Math.max(paidThrough,end);
    const finishDate=dayKey(end-1,zone);
    for (let cursor=start;cursor<end;) {
      const date=dayKey(cursor,zone);
      const stop=date===finishDate?end:Math.min(end,nextBoundary(cursor,date,zone));
      const ms=Math.max(0,stop-Math.max(first,cursor));
      const day=dayFor(date);
      const key=date+'|'+id;
      if (!rows.has(key)) {
        const row={...session,ms:0};
        rows.set(key,row);
        day.sessions.push(row);
      }
      rows.get(key).ms+=ms;
      day.ms+=ms;
      add(day.byCourse,course,ms);
      add(day.byKind,kind,ms);
      add(stats.byCourse,course,ms);
      add(stats.byKind,kind,ms);
      stats.totalMs+=ms;
      if (date>=weekStart) {
        stats.weekMs+=ms;
        add(stats.weekByCourse,course,ms);
      }
      if (date>=monthStart) stats.monthMs+=ms;
      cursor=stop;
    }
  }
  stats.todayMs=stats.days[today]?.ms||0;
  stats.dailyMet=stats.todayMs>=(settings.daily??30)*MINUTE;
  stats.weeklyMet=stats.weekMs>=(settings.weekly??210)*MINUTE;
  stats.recent=[...lastStudy].sort((a,b)=>b[1]-a[1]).map(([id])=>id);
  stats.plans=Object.values(data.plans||{}).filter(p=>p && !p.deleted && p.end>p.start)
    .map(p=>({...p,status:planStatus(p,now,credited.get(p.task),data.completions?.[p.task])}))
    .sort((a,b)=>a.start-b.start);

  let firstDate=stats.since;
  for (const [date,day] of Object.entries(stats.days)) {
    stats.days[date]=describe(stats,day);
    if (date<firstDate) firstDate=date;
  }
  for (let date=firstDate;date<=today;date=addDays(date,1)) {
    const {status}=dayInfo(stats,date);
    if (status==='active') {
      stats.activeDays++;
      stats.current++;
      stats.longest=Math.max(stats.longest,stats.current);
    } else if (date<today && status!=='rest') {
      if (status==='missed') stats.missedDays++;
      stats.current=0;
    }
  }
  return stats;
}

// The greeting and My Study should always point to the same unfinished item.
export function nextStudy(data,plans,tasks){
  const catalog=Object.values(tasks);
  const unfinished=t=>t&&!data.completions[t.task]?.done;
  const timer=data.timers.main;
  if(timer&&!timer.deleted&&unfinished(timer))return tasks[timer.task]||timer;
  const plan=plans.find(p=>(p.status==='open'||p.status==='upcoming')&&unfinished(tasks[p.task]));
  if(plan)return tasks[plan.task];

  const history=[
    ...Object.values(data.resume).filter(r=>!r.deleted).map(r=>({item:catalog.find(t=>t.url===r.url),at:r.updated})),
    ...Object.values(data.sessions).filter(r=>!r.deleted).map(r=>({item:tasks[r.task],at:r.spans.at(-1)[1]})),
    ...Object.values(data.completions).filter(r=>r.done).map(r=>({item:tasks[r.id],at:r.at}))
  ];
  const last=history.filter(r=>r.item).sort((a,b)=>b.at-a.at)[0]?.item;
  if(unfinished(last))return last;
  const remaining=catalog.filter(unfinished);
  if(last){
    const same=remaining.filter(t=>t.course===last.course);
    const following=catalog.slice(catalog.indexOf(last)+1).find(t=>t.course===last.course&&t.kind===last.kind&&unfinished(t));
    const next=following||same.find(t=>t.kind==='lecture')||same.find(t=>t.kind==='labs');
    if(next)return next;
  }
  return remaining.find(t=>t.kind==='lecture')||remaining.find(t=>t.kind==='labs')||remaining[0];
}

// A completion follows the course sequence even when a different study plan is open.
export function completionSummary(item,tasks,completions,today){
  const course=Object.values(tasks).filter(t=>t.course===item.course);
  const series=course.filter(t=>t.kind===item.kind);
  const unfinished=t=>!completions[t.task]?.done;
  const later=series.slice(series.findIndex(t=>t.task===item.task)+1).find(unfinished);
  const next=later||series.find(unfinished)||course.find(t=>['lecture','labs'].includes(t.kind)&&unfinished(t));
  const count=kind=>today.filter(t=>t.kind===kind).length;
  return {next,total:series.length,done:series.length-series.filter(unfinished).length,
    lectures:count('lecture'),labs:count('labs')};
}
