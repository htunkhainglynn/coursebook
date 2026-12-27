import {addDays} from './activity.js';

export const intervals=[1,3,7,14];

// Early practice is welcome, but only a due answer advances the schedule.
export function rateCard(id,last,today,known){
  if(known&&last&&!last.deleted&&(!last.due||last.due>today))return last;
  const step=known&&last&&!last.deleted?Math.min(last.step+1,intervals.length):0;
  return {id,step,again:!known,due:step===intervals.length?'':addDays(today,intervals[step])};
}

export function cardsFor(item){
  return [0,1,2].map(index=>({item,index,id:item.task+':'+index}));
}
export function reviewQueue(tasks,data,today){
  const due=[],fresh=[],later=[];
  let learned=0;
  for(const item of Object.values(tasks)){
    if(item.kind!=='lecture'||!data.completions[item.task]?.done)continue;
    for(const card of cardsFor(item)){
      const state=data.recall[card.id];
      if(!state||state.deleted)fresh.push(card);
      else if(!state.due)learned++;
      else if(state.due<=today)due.push(card);
      else later.push(card);
    }
  }
  const byDate=(a,b)=>data.recall[a.id].due.localeCompare(data.recall[b.id].due);
  return {fresh,due:due.sort((a,b)=>byDate(a,b)||Number(!!data.recall[b.id].again)-Number(!!data.recall[a.id].again)),later:later.sort(byDate),learned};
}

export function achievements(stats,completions,requirements){
  const complete=course=>requirements[course]?.length>0&&requirements[course].every(k=>completions[course+':'+k]?.done);
  let run=0,best=0,last='';
  for(const date of Object.keys(stats.days).sort()){
    if(stats.days[date].status!=='active')continue;
    run=last&&addDays(last,1)===date?run+1:1;
    best=Math.max(best,run);
    last=date;
  }
  const courses=Object.keys(requirements);
  return [
    {id:'glasses',name:'Hello, World!',goal:'Finish a lecture',wear:'Glasses',earned:stats.completed.lecture>0},
    {id:'hoodie',name:'No Segfault',goal:'Finish a lab',wear:'Hoodie',earned:stats.completed.labs>0},
    {id:'phones',name:'Cache Hit',goal:'Study 7 days in a row',wear:'Gold headphones',earned:best>=7},
    {id:'cap',name:'Root Access',goal:'Finish Operating Systems',wear:'Graduation cap',earned:complete('cs162')},
    {id:'crown',name:'Distributed Brain',goal:'Finish all six courses',wear:'Crown',earned:courses.length===6&&courses.every(complete)}
  ];
}

export function weekReport(stats,start){
  const days=Array.from({length:7},(_,i)=>stats.days[addDays(start,i)]).filter(Boolean);
  const completed=days.flatMap(day=>day.completions);
  const topics=new Map();
  for(const item of completed)topics.set(item.id,item);
  for(const day of days)for(const session of day.sessions){
    const key=session.task||session.id;
    if(session.ms&&!topics.has(key))topics.set(key,session);
  }
  return {
    ms:days.reduce((sum,d)=>sum+d.ms,0),
    active:days.filter(d=>d.status==='active').length,
    lectures:completed.filter(t=>t.kind==='lecture').length,
    labs:completed.filter(t=>t.kind==='labs').length,
    topics:[...topics.values()]
  };
}

export function memory(stats){
  const day=stats.days[addDays(stats.today,-1)];
  const count=day?.completions.length;
  const facts=[];
  if(count)facts.push('You finished '+count+' study item'+(count===1?'':'s')+' yesterday.');
  else if(day?.ms>=60000)facts.push('You studied for '+Math.floor(day.ms/60000)+' min yesterday.');
  if(stats.current>=2)facts.push(stats.current+' active days in your streak. Nice rhythm!');
  return facts.join(' ');
}
