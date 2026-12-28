import {gifts} from './journey-rules.js';
import {catalog} from './awards.js';
// Each drawing has a 100 × 50 local coordinate system and a joint on Bit’s shell.
const ink='#202342',gold='#ffc344',mint='#37e4bf',purple='#8b69ef',red='#ff5879',sky='#60caff',snow='#f3f4ff';
const path=(d,c='none',width=3,stroke=ink)=>`<path d="${d}" stroke="${stroke}" fill="${c}" stroke-width="${width}"/>`;
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${ink}" stroke-width="2"/>`;
const rect=(x,y,w,h,c,r=4)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${ink}" stroke-width="2.5"/>`;
const bolt=path('M52 4L35 26h13l-4 18 22-26H53z',gold);
const terminal=path('M40 18l7 6-7 6m12 0h9','none',3,snow);
const chip=c=>path('M34 12h32v28H34zM42 6v6m8-6v6m8-6v6M42 40v5m8-5v5m8-5v5M28 19h6m-6 7h6m-6 7h6m32-14h6m-6 7h6m-6 7h6',c)+rect(41,18,18,16,ink);
const helmet=c=>path('M10 37C11-5 89-5 90 37Z',c)+rect(5,34,90,10,c);
const mast=path('M50 46V21M37 46h26','none',5);
const visor=c=>rect(3,6,94,38,c,16)+rect(13,13,74,25,ink,9)+path('M29 20v10m42-10v10','none',5,mint);
const side=c=>rect(14,4,72,42,c,8)+path('M26 12h46','none',3,snow);
const lens=(color,round)=>(path('M5 20h9m72 0h9M45 24h10')+(round?dot(29,24,16,'none')+dot(71,24,16,'none'):rect(10,9,35,30,'none',8)+rect(55,9,35,30,'none',8))).replaceAll(ink,color);
const check=path('M42 24l6 6 12-13','none',5,mint);
const drawings={
 beacon:mast+dot(50,15,12,sky)+dot(50,15,5,snow),
 core:chip(red),
 wings:side(sky)+path('M48 23L8 7l7 22 33 13 37-13 7-22Z',purple),
 star:dot(50,24,18,purple)+bolt,
 diadem:path('M12 38L4 10l27 13L50 2l19 21L96 10 88 38Z',mint)+terminal,

 hello:helmet(ink)+path('M36 33h54l7 6H40Z',mint)+terminal,
 safe:helmet(gold)+path('M37 9v19M63 9v19M50 6v21','none',5,'#e59320'),
 manual:lens(mint,true),commit:dot(50,25,21,red)+path('M42 37V13m0 16q16 0 16-12','none',4,snow)+dot(58,15,4,snow)+dot(42,13,4,snow),
 boot:mast+dot(50,16,13,mint)+path('M50 7v8M43 12a9 9 0 1 0 14 0'),
 cache:mast+bolt,warm:chip(mint)+dot(50,26,5,snow),
 hot:path('M8 7q42 15 84 0v17l-17 4 12 15-22 3-9-15Q30 34 8 24Z',red)+path('M17 15l11 6 2-5 8 8m24-4 9-5 2 6 10-7','none',4,gold),
 constant:rect(17,6,66,38,purple)+path('M29 16a7 10 0 1 0 .1 0M47 14q-9 11 0 22m6-15 5-5v17m8-19q9 11 0 22','none',3,snow),
 long:side(ink)+rect(24,17,49,21,mint)+path('M40 18v17m15-17v17'),
 daemon:path('M24 43Q1 34 9 4Q16 25 39 29M76 43Q99 34 91 4Q84 25 61 29',red),
 century:chip(gold)+path('M45 25l5-5 5 5-5 6z',gold),
 storage:side(sky)+dot(61,28,11,snow)+dot(61,28,4,ink)+path('M24 20h14m-14 8h9'),
 cold:helmet(purple)+dot(50,7,6,snow)+path('M21 38h58','none',5,snow),
 recover:rect(21,12,58,26,'#ffae8e',12)+path('M50 17v16m-8-8h16','none',5,snow),
 stack:rect(14,32,70,13,sky)+rect(21,18,68,14,red)+rect(13,4,65,14,gold)+path('M23 11h49m-41 14h49m-55 13h49','none',3,snow),
 memory:side(mint)+[24,43,62].map(x=>rect(x,17,14,20,ink)).join('')+path('M25 41h49','none',4,gold),
 undefined:visor(purple)+path('M7 19h11m63 14h14M38 20h10m0 9h9','none',4,red),
 machine:rect(20,4,60,37,ink)+terminal+path('M12 39h76l-8 7H20z',sky),
 debug:dot(43,19,16,sky)+path('M55 31l16 13','none',8)+path('M35 16l6-5','none',4,snow),
 passed:visor(mint)+check,
 builder:rect(5,11,90,19,'#a55b46')+rect(38,8,24,24,gold)+rect(12,17,17,23,sky)+rect(71,17,17,23,mint),
 make:path('M61 5q-19-2-16 16L19 37q-3 10 8 9l25-19q21 4 21-17l-11 9-9-6z',sky),
 source:side(red)+path('M24 19h22l4 4 4-4h22v18H55l-5 4-5-4H24Z',snow)+path('M50 23v17'),
 accepted:path('M16 7L50 20 84 7v36L50 30 16 43Z',purple)+dot(50,25,9,gold),
 cite:lens(gold,false),deep:visor(sky)+path('M42 36l8-6 8 6','none',4,snow),
 literature:path('M10 5l40 14L90 5v39H10Z',ink)+path('M25 12l25 24 25-24','none',6,gold),
 knowledge:rect(10,30,80,12,ink)+[25,44,63].map((x,i)=>rect(x,4,16,26,[red,gold,sky][i])).join(''),
 bare:helmet(sky)+chip(gold),
 root:path('M16 41L7 9l25 13L50 3l18 19L93 9 84 41Z',gold)+dot(50,26,7,red),
 packet:mast+dot(50,23,6,mint)+path('M39 14q11-10 22 0M31 9q19-15 38 0','none',4,sky),
 query:side(purple)+[30,20,10].map(y=>path('M31 '+y+'q19-8 38 0v9q-19 8-38 0z',gold,2)).join(''),
 consensus:path('M19 36L6 17Q50-6 94 17L81 36Z',snow)+rect(17,31,66,12,ink)+dot(50,20,8,gold),
 shell:path('M8 41L29 32 48 3l27 4-15 7 11 18 21 9Z',purple)+terminal,
 agent:rect(19,9,62,34,ink,15)+dot(38,25,6,mint)+dot(62,25,6,mint)+path('M17 28L5 16m78 12 12-12','none',5,sky),
 brain:mast+path('M22 11q3 35 47 20z',sky)+path('M46 23L64 8')+dot(64,8,5,red),
 turing:rect(26,20,48,21,gold)+path('M4 17L50 4l46 13-46 12Z',gold)+path('M82 22v19','none',4,red),
 abstraction:path('M8 6L50 19 92 6v38H8Z',ink)+path('M17 18h11v9h12v10M83 18H72v9H60v10','none',3,mint),
 panic:helmet(gold)+path('M13 34L6 10l18 12M87 34l7-24-18 12',red)+bolt,
 consistent:path('M12 25q8-23 65-12l-8-8m8 8-13 4M88 25Q80 48 23 37l8 8m-8-8 13-4','none',6,mint),
 'missing-bit':chip(snow)+[red,gold,mint,sky,purple].map((c,i)=>path('M'+(43+i*3.5)+' 20v12','none',3,c)).join('')
};
export const svgFor=id=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50" width="300" height="150" stroke-linecap="round" stroke-linejoin="round">${drawings[id]||''}</svg>`;
const anchors={head:[0,1.49,.75,2.55],signal:[0,1.74,.42,2],eyes:[0,.39,1.43,2.49],body:[0,-.87,1.25,2.15],pack:[-1.41,-.18,.01,1.66],hand:[1.7,-.39,.88,1.52],fx:[1.88,1.23,.26,1.5]};
export const gear=[...catalog,...gifts].map(a=>({...a,anchor:anchors[a.slot],src:'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svgFor(a.id))}));
