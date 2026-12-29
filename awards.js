import {original} from './original.js';
import {addDays,dayInfo} from './activity.js';

export const programCourses=['cs162','missing'];
export const slots={head:'Headwear',eyes:'Eyewear',signal:'Antennas',pack:'Backpacks',body:'Clothing',hand:'Handheld items',fx:'Special effects'};
/** @type {Array<[string,string,string,string,string,number,string]>} */
const rules=[
 ['hello','Hello, World!','Terminal cap','head','lecture',1,'Complete a lecture'],
 ['safe','No Segfault','Safety helmet','head','labs',1,'Complete a lab'],
 ['manual','RTFM','Tiny glasses','eyes','readings',1,'Complete a reading assignment'],
 ['commit','First Commit','Git branch pin','body','sessions',1,'Finish a recorded study session'],
 ['boot','Boot Sequence','Boot-up antenna','signal','boot',3,'Complete a lecture, a lab and a reading'],
 ['cache','Cache Hit','Lightning antenna','signal','streak',7,'Study on 7 consecutive days'],
 ['warm','Warm Cache','Glowing processor','fx','streak',14,'Study on 14 consecutive days'],
 ['hot','Hot Path','Flame-pattern scarf','body','streak',30,'Study on 30 consecutive days'],
 ['constant','O(1) Habit','Complexity badge','body','goals',30,'Reach the daily goal on 30 days'],
 ['long','Long-Running Process','Battery backpack','pack','hours',25,'Study for 25 hours'],
 ['daemon','Daemon Mode','Tiny daemon horns','head','hours',50,'Study for 50 hours'],
 ['century','Century of Cycles','Golden CPU','fx','hours',100,'Study for 100 hours'],
 ['storage','Persistent Storage','SSD backpack','pack','days',100,'Study on 100 different days'],
 ['cold','Cold Boot','Winter beanie','head','return',1,'Return after at least 7 inactive days'],
 ['recover','Crash Recovery','Repair patch','body','recovery',1,'Study after missing a scheduled day'],
 ['stack','Stack Overflow','Stack of books','hand','labs',5,'Complete 5 labs'],
 ['memory','Memory Leak Survivor','RAM backpack','pack','labHours',10,'Log 10 lab hours'],
 ['undefined','Undefined Behavior','Glitch-pattern visor','eyes','labs',10,'Complete 10 labs'],
 ['machine','It Works on My Machine','Miniature laptop','hand','labs',20,'Complete 20 labs'],
 ['debug','Debugger Attached','Debugging magnifier','hand','labHours',25,'Log 25 lab hours'],
 ['passed','All Tests Passed','Green checkmark visor','eyes','labCourses',1,'Finish all required labs in one course'],
 ['builder','Systems Builder','Engineer tool belt','body','labCourses',3,'Finish all required labs in 3 courses'],
 ['make','Make All','Miniature wrench','hand','programs',1,'Finish all programming assignments in one course'],
 ['source','Read the Source','Book-shaped backpack','pack','readings',5,'Complete 5 reading assignments'],
 ['accepted','Paper Accepted','Scholar bow tie','body','papers',1,'Complete a research paper'],
 ['cite','Citation Needed','Academic glasses','eyes','papers',5,'Complete 5 research papers'],
 ['deep','Deep Dive','Diving goggles','eyes','readHours',10,'Log 10 reading hours'],
 ['literature','Literature Review','Scholar robe','body','readings',20,'Complete 20 readings'],
 ['knowledge','Knowledge Base','Library hat','head','readingCourses',1,'Finish all required readings in one course'],
 ['bare','Bare Metal','CPU helmet','head','15213',1,'Complete Computer Systems'],
 ['root','Root Access','Root crown','head','cs162',1,'Complete Operating Systems'],
 ['packet','Packet Wizard','Network antenna','signal','cs144',1,'Complete Computer Networking'],
 ['query','Query Optimizer','Database backpack','pack','15445',1,'Complete Database Systems'],
 ['consensus','Consensus Reached','Raft captain hat','head','mit6824',1,'Complete Distributed Systems'],
 ['shell','Shell Sorcerer','Wizard hat','head','missing',1,'Complete Missing Semester'],
 ['agent','Agent Initialized','AI companion drone','fx','agent',1,'Complete the Agentic Coding lecture'],
 ['brain','Distributed Brain','Satellite antenna','signal','courses',6,'Finish all six original courses'],
 ['turing','Turing Complete','Golden graduation cap','head','required',1,'Complete every required original activity'],
 ['abstraction','The Last Abstraction','Circuit-pattern cloak','body','core',5,'Finish Systems, OS, Databases, Networks and Distributed Systems'],
 ['panic','Kernel Panic Survivor','Legendary engineer helmet','head','labs',50,'Complete 50 distinct labs'],
 ['consistent','Eventually Consistent','Synchronization halo','fx','days',180,'Study on 180 distinct days'],
 ['missing-bit','The Missing Bit','Rainbow processor core','fx','all',1,'Complete all original activities, including optional work']
];
export const legacy={glasses:['hello','Glasses','eyes'],hoodie:['safe','Hoodie','body'],phones:['cache','Gold headphones','head'],cap:['root','Graduation cap','head'],crown:['brain','Crown','head']};
export const catalog=rules.map(([id,name,wear,slot,metric,goal,description],i)=>({id,parent:null,name,wear,slot,metric,goal,description,legendary:i>=37}));
export const items=[...catalog,...Object.entries(legacy).map(([id,[parent,wear,slot]])=>({id,parent,wear,slot}))];
export const outfitLimit=5;
export function outfit(ids,earned,choices=items){
  const worn=new Map();
  for(const id of ids){
    const item=choices.find(x=>x.id===id);
    if(!item||!earned.has(item.parent||id))continue;
    const slot=item.slot==='signal'?'head':item.slot;
    if(worn.has(slot)||worn.size<outfitLimit)worn.set(slot,id);
  }
  return [...worn.values()];
}
export function evaluate(stats,data,unlocks={}){
  const done=id=>!!data.completions[id]?.done&&!data.completions[id].deleted;
  const hour=3600000;
  const m={...stats.completed,hours:stats.totalMs/hour,labHours:(stats.byKind.labs||0)/hour,
    readHours:((stats.byKind.readings||0)+(stats.byKind.papers||0))/hour,days:stats.activeDays,
    agent:+done('missing:lecture-7'),sessions:Object.values(data.sessions||{}).filter(s=>!s.deleted&&s.spans?.length).length,
    boot:['lecture','labs','readings'].filter(k=>stats.completed[k]).length,goals:0,streak:0,return:0,recovery:0,
    labCourses:0,readingCourses:0,programs:0,courses:0,core:0,required:0,all:0};
  let run=0,last='',required=0,total=0;
  for(const date of Object.keys(stats.days).sort()){
    const day=stats.days[date];
    if(day.status!=='active')continue;
    const goal=data.settings.goalHistory?.filter(r=>r.day<=date).at(-1)?.minutes||data.settings.daily||30;
    if(day.ms>=goal*60000)m.goals++;
    run=last&&addDays(last,1)===date?run+1:1;
    if(last&&addDays(last,8)<=date)m.return=1;
    if(!m.recovery)for(let d=last?addDays(last,1):stats.since;d<date;d=addDays(d,1)){
      if(dayInfo(stats,d).status==='missed'){m.recovery=1;break}
    }
    last=date;m.streak=Math.max(m.streak,run);
  }
  for(const [id,plan] of Object.entries(original)){
    const complete=k=>done(id+':'+k);
    const subset=kind=>plan.required.filter(k=>k.startsWith(kind+'-'));
    const finished=keys=>keys.length&&keys.every(complete)?1:0;
    m[id]=plan.all.filter(complete).length;
    m.courses+=finished(plan.all);
    if(id!=='missing')m.core+=finished(plan.all);
    m.labCourses+=finished(subset('labs'));
    m.readingCourses+=finished(subset('readings'));
    if(programCourses.includes(id))m.programs+=finished(subset('assignments'));
    m.required+=plan.required.filter(complete).length;required+=plan.required.length;
    m.all+=m[id];total+=plan.all.length;
  }
  return catalog.map(a=>{
    const goal=original[a.metric]?.all.length||({required,all:total})[a.metric]||a.goal;
    const value=Math.min(goal,m[a.metric]);
    const at=unlocks[a.id]?.at||0;
    const hours=/hours/i.test(a.metric);
    const progress=hours?Math.floor(value)+'h '+Math.floor(value*60%60)+'m / '+goal+'h':value+' / '+goal;
    return {...a,goal,value,progress,at,earned:!!at||value>=goal};
  });
}
