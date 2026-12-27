export const buckets=['sessions','completions','plans','settings','positions','resume','timers','books','recall'];
export const kinds={lecture:'Lectures',labs:'Labs',assignments:'Assignments',readings:'Readings',papers:'Papers',independent:'Independent study',debugging:'Debugging'};
const idOK=s=>typeof s==='string' && /^[\w][\w.:-]{0,149}$/.test(s) && !Object.hasOwn(Object.prototype,s) && s!=='prototype';
const time=ms=>Number.isSafeInteger(ms)&&ms>=946684800000&&ms<4102444800000;
const days=d=>Array.isArray(d)&&d.length<=7&&d.every(x=>Number.isInteger(x)&&x>=0&&x<=6);
const limit=(n,max)=>Number.isInteger(n)&&n>0&&n<=max;
export function valid(bucket,r,now=Date.now()){
  if(!buckets.includes(bucket)||!r||!idOK(r.id)||!Number.isSafeInteger(r.updated)||r.updated<0||r.updated>now+300000)return false;
  if(r.url!=null && (typeof r.url!=='string'||!/^\/(?!\/)[a-zA-Z0-9/._?&#=:%+-]*$/.test(r.url)||r.url.length>600))return false;
  if(r.title!=null && (typeof r.title!=='string'||r.title.length>550))return false;
  if(r.deleted===true)return bucket!=='settings';
  if(bucket==='settings'){
    try{new Intl.DateTimeFormat('en',{timeZone:r.zone});}catch{return false}
    return r.id==='main' && typeof r.zone==='string' && time(r.since) && days(r.days)
      && limit(r.daily,1440)&&limit(r.weekly,10080)
      &&Array.isArray(r.thresholds)&&r.thresholds.length===3&&r.thresholds.every((n,i)=>limit(n,1440)&&(!i||n>r.thresholds[i-1]))
      &&Array.isArray(r.schedule)&&r.schedule.every(e=>e&&time(e.at)&&days(e.days));
  }
  if(bucket==='recall'){
    const due=r.due;
    return /^[\w-]+:lecture-\d+(?:\.\d+)?:[012]$/.test(r.id)&&typeof r.again==='boolean'&&Number.isInteger(r.step)&&r.step>=0&&r.step<=4&&
      (r.step===4?due==='':typeof due==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(due)&&
        Number.isFinite(Date.parse(due))&&new Date(due).toISOString().slice(0,10)===due);
  }
  if(bucket==='completions')return typeof r.done==='boolean'&&(r.at===0||time(r.at))&&r.id.includes(':');
  if(bucket==='positions')return Number.isFinite(r.position)&&r.position>=0&&r.position<864000&&Array.isArray(r.coverage)&&r.coverage.every(s=>Array.isArray(s)&&s.length===2&&s.every(Number.isFinite));
  if(bucket==='books')return (!r.page||limit(r.page,100000))&&(!r.bookmarks||Array.isArray(r.bookmarks));
  if(bucket==='resume')return !!r.url;
  if(!idOK(r.course)||typeof r.title!=='string'||!r.url||(r.task&&!idOK(r.task)))return false;
  if(bucket==='plans')return time(r.start)&&time(r.end)&&r.end>r.start&&r.end-r.start<=86400000&&!!r.task;
  return Object.hasOwn(kinds,r.kind)&&Array.isArray(r.spans)&&r.spans.length<=1500&&
    (bucket==='timers'?r.id==='main'&&(!r.started||time(r.started)):r.spans.length>0)&&
    r.spans.every(s=>Array.isArray(s)&&s.length===2&&s.every(time)&&s[1]>s[0]&&s[1]<=now+300000&&(bucket==='timers'||s[1]-s[0]<=7*86400000));
}
