import {topics} from './journey-rules.js';
import {intervals} from './learning.js';

// Prerequisites point toward foundations. Related links may connect different courses.
const extra={
  lsm:['LSM Tree','15445:papers-6311c54f30c246','15445:lecture-5','15445:lecture-3'],
  compaction:['LSM Tree Compaction','15445:papers-6311c54f30c246','15445:lecture-5'],
  wal:['WAL','15445:lecture-21','15445:lecture-22','15445:papers-c77986b98c1d91','15445:assignments-f922d9f410b558'],
  fsync:['fsync','cs162:lecture-21','15213:lecture-16'],
  pages:['Page Cache','cs162:lecture-21','cs162:lecture-17','15213:lecture-16'],
  inode:['Inode','cs162:lecture-20','cs162:lecture-19','cs162:labs-73ebcd9fea1089'],
  files:['Open File Table','cs162:lecture-4','15213:lecture-16'],
  mini:['Mini Filesystem','cs162:labs-73ebcd9fea1089','cs162:lecture-20','cs162:lecture-21']
};
const rows={
  lsm:['wal','compaction pool','How would a write reach a sorted file, and where would you look for a newer value?'],
  compaction:['lsm','wal cache','How would you merge overlapping runs without reviving a deleted key?'],
  wal:['fsync','pool raft','Explain write-ahead logging. What can a database promise just before a power failure?'],
  fsync:['pages','wal files','What is the difference between a successful write and a durable update?'],
  pages:['inode','vm pool','Trace a buffered read followed by a write. Which copy is dirty?'],
  inode:['files','mini','What survives when you rename a file or give it a second name?'],
  files: ['','mini shell','How can two descriptors share an offset while two opens of one file do not?'],
  mini:['inode files','pages fsync','Walk me through creating and recovering a file in a small filesystem.'],
  shell:['','files git','How do bytes flow between processes in a pipeline?'],
  git:['shell','', 'How could two branches share history without sharing a working tree?'],
  bits:['','stack cache','Explain why an unsigned counter can become smaller after an increment.'],
  stack:['bits','vm','Trace a nested call. Which state has to survive a return?'],
  cache:['bits','pages pool','Why can changing loop order change the cost of accessing the same data?'],
  vm:['bits','pages stack','How does a process turn a virtual address into a physical address?'],
  locks:['','scheduling pool','Show how a shared update can be lost and how you would protect it.'],
  scheduling:['','locks','How would you balance responsiveness against throughput?'],
  sql:['','pool map','How do grouping and nulls change a query result?'],
  pool:['cache','wal pages locks','What can a database evict safely when every frame looks busy?'],
  tcp:['','raft','What can a receiver deduce from one read of a TCP connection?'],
  raft:['tcp wal','map','Why do overlapping majorities matter after a leader failure?'],
  map:['','sql raft','How does a shuffle bring values for the same key together?']
};
const split=s=>s?s.split(' '):[];
export const concepts=Object.fromEntries(Object.entries({...extra,...topics}).map(([id,[name,...sources]])=>{
  const [needs,related,prompt]=rows[id];
  const course=sources[0].split(':')[0];
  return [id,{id,name,sources,course,needs:split(needs),related:split(related),prompt,
    kind:['lsm','mini'].includes(id)?'Project':'Concept'}];
}));
export const states={new:'Unexplored',learning:'Learning',understood:'Understood',verified:'Mastery verified',due:'Review needed'};
export const conceptList=Object.values(concepts);
export const isConcept=id=>typeof id==='string'&&Object.hasOwn(concepts,id);
export const emptyMap=()=>({path:[],checkpoints:[],diary:[],notes:[],checks:[],verified:{},limit:3,active:null});
export function summarize(frame){
  return [['Objective',frame.objective],['Progress',frame.progress],['Open questions',frame.questions],['Files',frame.files],['Next action',frame.next]]
    .filter(([,v])=>v?.trim()).map(([label,v])=>label+' — '+v.trim()).join('\n');
}
export function evidence(j,id){
  const map=j.knowledge||emptyMap();
  const tests=j.attempts.flatMap(a=>a.results.filter(r=>r.skill===id).map(r=>({
    id:a.id,at:a.finished,level:true,score:r.points,passed:r.points>=80&&r.essential,
    questions:a.questions.flatMap((q,i)=>q.skill===id?[{...q,response:a.draft[i]}]:[])
  })));
  return [...tests,...map.checks.filter(c=>c.concept===id)].sort((a,b)=>a.at-b.at);
}
const day=86400000;
export function mastery(j,id,now=Date.now()){
  const map=j.knowledge||emptyMap(),checks=evidence(j,id);
  const notes=map.notes.filter(n=>n.concept===id);
  const last=checks.at(-1),self=notes.filter(n=>n.rating).at(-1);
  let due=0,step=-1;
  for(const check of checks){
    if(check.passed&&check.at<due)continue;
    step=check.passed?Math.min(step+1,intervals.length-1):-1;
    due=check.at+(check.passed?intervals[step]*day:0);
  }
  const manual=self&&(!last||self.at>last.at);
  if(manual)due=due?Math.min(due,self.at+day):self.at+day;
  const seen=notes.length||map.path.some(f=>f.concept===id)||map.checkpoints.some(f=>f.concept===id)||
    map.diary.some(d=>d.concepts.includes(id))||map.active?.concept===id;
  const weak=last&&!last.passed||manual&&self.rating==='again';
  const state=weak||due&&due<=now?'due':last?.passed?'verified':self?.rating==='understood'?'understood':seen?'learning':'new';
  const foundational=conceptList.filter(c=>c.needs.includes(id)).length;
  const priority=(weak?50:0)+(last?100-last.score:0)+foundational*4+(due?Math.max(0,(now-due)/day):0);
  return {state,due,last,priority};
}
export function reviewQueue(j,now=Date.now()){
  return conceptList.map(c=>({id:c.id,...mastery(j,c.id,now)})).filter(c=>c.state==='due').sort((a,b)=>b.priority-a.priority);
}
