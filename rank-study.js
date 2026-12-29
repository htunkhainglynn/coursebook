import {topics} from './journey-rules.js';

// My Study supplies the preferred activity. Only checked sources of a new
// topic advance topic coverage, but time on any activity counts.
export function rankStudy(rank,entry,totalMs,preferred,tasks){
  const minutesLeft=Math.max(0,Math.ceil((rank.hours*3600000-totalMs)/60000));
  if(entry.covered.length>=rank.count){
    // If all work is checked, revisit a known topic to log the remaining time.
    const review=topics[entry.covered[0]].slice(1).map(id=>tasks[id]).find(Boolean);
    return {item:preferred||review,review:!preferred,minutesLeft};
  }
  const sources=new Map();
  for(const [key,[name,...ids]] of Object.entries(topics)){
    if(!entry.covered.includes(key))for(const id of ids)sources.set(id,name);
  }
  const catalog=Object.values(tasks);
  const start=catalog.findIndex(t=>t.task===preferred?.task);
  const sameCourse=t=>t.course===preferred?.course&&sources.has(t.task);
  const item=catalog.find((t,i)=>i>=start&&sameCourse(t))||catalog.find(sameCourse)||
    catalog.find(t=>sources.has(t.task));
  return {item,topic:sources.get(item?.task),minutesLeft};
}
