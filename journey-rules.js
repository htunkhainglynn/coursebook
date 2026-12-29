import {original} from './original.js';
import {items} from './awards.js';

export const version=1;
export const passMark=80;
export const dimensions=['Understanding','Design','Tracing & debugging','Application'];
export const weights=[30,25,25,20];
// Any listed source can establish coverage of this specific skill.
export const topics={
  shell:['Shell pipelines','missing:lecture-1'],
  git:['Git history','missing:lecture-5','missing:readings-68416706a04201'],
  bits:['Unsigned arithmetic','15213:lecture-3','15213:readings-c70c5ad158a9f5','15213:labs-b462c7f5724c99'],
  stack:['Procedure calls','15213:lecture-7','15213:readings-b82e87d742ed7b'],
  cache:['Cache locality','15213:lecture-12','15213:readings-6525a067613dc8','15213:labs-8c6c6871e805aa'],
  vm:['Address translation','cs162:lecture-13','15213:lecture-17'],
  locks:['Mutual exclusion','cs162:lecture-6.5','cs162:lecture-6','15213:lecture-24','cs162:labs-bb2b8bb63edea4'],
  scheduling:['CPU scheduling','cs162:lecture-10'],
  sql:['SQL aggregation','15445:lecture-2','15445:readings-b4e67e81a582e9'],
  pool:['Buffer pools','15445:lecture-4','15445:labs-b141b8e2e67a0e'],
  tcp:['TCP byte streams','cs144:lecture-4','cs144:labs-a1fd8d82d8a6fa','cs144:labs-5e6c2688dab915'],
  raft:['Raft majorities','mit6824:lecture-6','mit6824:lecture-7','mit6824:labs-8e0dc91fd5d1f4','mit6824:papers-41f6533c3ad249','mit6824:papers-2a8ead6e349dfe'],
  map:['MapReduce grouping','mit6824:lecture-1','mit6824:papers-7b8136cb5cda36','mit6824:labs-ace4ec41bf80dd']
};
export const stages=[
  {id:'baby',name:'Baby Bit',hours:0,count:0,moves:[]},
  {id:'byte',name:'Byte',hours:10,count:1,moves:['acro'],gift:'beacon'},
  {id:'kernel',name:'Kernel',hours:50,count:2,moves:['breakdance','rebuild'],gift:'core'},
  {id:'super',name:'Superuser',hours:150,count:3,moves:['jet','portal'],gift:'wings'},
  {id:'legend',name:'Legendary Bit',hours:300,count:4,moves:['nova'],gift:'star'}
];
export const challenges=[
  {id:'stackLab',name:'Stack Overflow · Mastery',labs:5,skills:['stack'],moves:['double']},
  {id:'os',name:'Root Access · Mastery',course:'cs162',skills:['vm','locks','scheduling'],moves:['float','terminal'],gift:'diadem'},
  {id:'agreement',name:'Consensus Reached · Mastery',course:'mit6824',skills:['raft','map'],moves:['clones']}
];
/** @type {Array<{id:string,name:string,moves:string[],hours?:number,count?:number,course?:string,skills?:string[],labs?:number,gift?:string}>} */
export const rules=[...stages.slice(1),...challenges];
export const gifts=[
  {id:'beacon',wear:'Byte beacon',slot:'signal'},
  {id:'core',wear:'Kernel badge',slot:'body'},
  {id:'wings',wear:'Jet wings',slot:'pack'},
  {id:'star',wear:'Constellation',slot:'fx'},
  {id:'diadem',wear:'Root crown',slot:'head'}
];
export const groups={
  Gestures:{wave:'Hello wave',hug:'Hug',heart:'Heart hands',peek:'Peekaboo',juggle:'Juggle',dab:'Jump & dab'},
  Dances:{dance:'Victory dance',disco:'Disco',shuffle:'Shuffle',moonwalk:'Moonwalk',scorpion:'Scorpion freeze',breakdance:'Windmill',clones:'Synchronized clones'},
  'Physical movements':{lecture:'Happy jump',flip:'Backflip',spin:'Star spin',soar:'Flight',wake:'Stretch',bounce:'Bounce',dizzy:'Dizzy wobble',tumble:'Tumble',land:'Landing',acro:'Acrobatic jump',double:'Double backflip'},
  'Facial expressions':{wink:'Wink',laugh:'Giggles',nap:'Sleep'},
  'Special abilities':{scholar:'Scholar spiral',float:'Levitation',jet:'Jet flight',portal:'Rainbow portal'},
  'Celebration effects':{lab:'Victory twirl',burst:'Pixel burst',rebuild:'Pixel reconstruction',terminal:'Kernel cascade'},
  'Evolution transformations':{nova:'Supernova'}
};
export const moves=Object.assign({},...Object.values(groups));
export const occasions={default:'Default',lecture:'Lecture',labs:'Lab',readings:'Reading or paper',daily:'Daily goal',award:'Achievement',test:'Passed test',course:'Completed course',evolution:'Evolution'};
export const effects=['Sparkles','Hearts','Pixels','Aurora'];
export const owner=id=>rules.find(r=>r.moves.includes(id)||r.gift===id);
export const allowed=(j,id)=>id==='scholar'?!!j.scholar:!!(Object.hasOwn(moves,id)&&(!owner(id)||j.wins[owner(id).id]));
export const unlockedGear=(j,earned)=>[...items.filter(i=>earned.includes(i.parent||i.id)),...gifts.filter(g=>j.wins[owner(g.id).id])];
export function validPreset(j,p,earned){
  if(!p||typeof p.name!=='string'||!p.name.trim()||p.name.length>40||!effects.includes(p.effect))return false;
  if(!Array.isArray(p.steps)||!p.steps.length||p.steps.length>8||!p.steps.every(id=>typeof id==='string'&&allowed(j,id)))return false;
  const gear=unlockedGear(j,earned);
  if(!Array.isArray(p.wear)||p.wear.length>5)return false;
  const slots=p.wear.map(id=>gear.find(i=>i.id===id)?.slot).map(s=>s==='signal'?'head':s);
  return !slots.includes(undefined)&&new Set(slots).size===slots.length;
}
export function fresh(){
  return {wins:{},attempts:[],active:null,favorites:[],notes:[],presets:[],bindings:{},equipped:[],eligibility:{}};
}
export function opportunities(j,stats,completions){
  const done=id=>completions[id]?.done&&!completions[id]?.deleted;
  const covered=Object.keys(topics).filter(k=>j.knowledge?.verified?.[k]||topics[k].slice(1).some(done));
  return rules.map(rule=>{
    const prior=stages[stages.findIndex(r=>r.id===rule.id)-1];
    const needed=rule.course?original[rule.course].required.map(key=>rule.course+':'+key):[];
    const count=needed.filter(done).length;
    const checks=[];
    const add=(label,value,goal)=>checks.push({label,value,goal});
    if(rule.hours)add('Study hours',Math.floor(stats.totalMs/3600000*10)/10,rule.hours);
    if(prior?.hours)add(prior.name+' passed',Number(!!j.wins[prior.id]),1);
    if(rule.count)add('Study topics',covered.length,rule.count);
    if(rule.labs)add('Labs',stats.completed.labs,rule.labs);
    if(needed.length)add(rule.course==='cs162'?'CS 162 required items':'6.824 required items',count,needed.length);
    for(const k of rule.skills||[])add(topics[k][0],Number(covered.includes(k)),1);
    return {id:rule.id,checks,covered,missing:needed.filter(k=>!done(k)),eligible:checks.every(c=>c.value>=c.goal)};
  });
}
