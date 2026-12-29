import {topics} from './journey-rules.js';

// My Study selects the activity. Rank requirements only describe its credit.
export function rankStudy(rank,entry,totalMs,item){
  const minutesLeft=Math.max(0,Math.ceil((rank.hours*3600000-totalMs)/60000));
  const topicsLeft=Math.max(0,rank.count-entry.covered.length);
  const key=topicsLeft&&item&&Object.keys(topics).find(id=>
    !entry.covered.includes(id)&&topics[id].slice(1).includes(item.task));
  return {topic:key?topics[key][0]:undefined,minutesLeft,topicsLeft};
}
