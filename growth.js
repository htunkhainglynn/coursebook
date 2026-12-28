// Cosmetic growth follows existing permanent awards. It never grants a test or rank.
import {stages,challenges} from './journey-rules.js';

export const milestones={
  safe:'First lab',hello:'First lecture',manual:'First reading',accepted:'First paper',
  stack:'Five labs',passed:'All required labs in a course',cache:'Seven-day streak',
  bare:'Computer Systems',root:'Operating Systems',packet:'Networking',query:'Databases',
  consensus:'Distributed Systems',shell:'Missing Semester',turing:'All required coursework',
  'missing-bit':'Every original activity'
};
export const rankOf=wins=>stages.filter(r=>r.id==='baby'||wins[r.id]).at(-1);
export function growth(awards,wins){
  const earned=awards.filter(a=>a.earned&&milestones[a.id]);
  const lab=earned.some(a=>a.id==='safe');
  const count=earned.length+challenges.filter(c=>wins[c.id]).length;
  // Give the first lab an extra visible jump, keeping the largest model inside its hit area.
  const size=1+(lab?.075:0)+.035*Math.sqrt(count);
  return {count,lab,size};
}
