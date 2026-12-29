import {items,slots,outfit,outfitLimit,programCourses} from './awards.js';
import {original} from './original.js';
import {sitePath} from './paths.js';
import {events,data} from './store.js';
import {$,names,tasks} from './timer.js';

const picture=id=>sitePath('/closet/'+id+'.webp');
const past=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
const tones={body:'rose',signal:'sky',head:'peach',fx:'violet',eyes:'mint',pack:'sky',hand:'mint'};
const units={lecture:'lectures',labs:'labs',readings:'readings',papers:'papers',sessions:'sessions',
  boot:'types',streak:'best streak',days:'days',goals:'goal days',courses:'courses',core:'courses',required:'activities',all:'activities',labCourses:'courses'};
function evidence(item){
  const {metric,id}=item;
  if(id==='panic'){
    const available=Object.keys(tasks).filter(key=>key.includes(':labs-')).length;
    if(available<item.goal)return available+' distinct labs available so far';
  }
  if(item.earned)return '';
  if(metric==='boot'){
    const missing=['lecture','labs','readings'].filter(kind=>!Object.entries(data.completions).some(([k,r])=>k.includes(':'+kind+'-')&&r.done&&!r.deleted));
    return 'Still needed · '+missing.join(', ');
  }
  const kind={programs:'assignments',labCourses:'labs',readingCourses:'readings'}[metric];
  if(!kind)return '';
  const paths=Object.entries(original).flatMap(([course,plan])=>{
    if(metric==='programs'&&!programCourses.includes(course))return [];
    const keys=plan.required.filter(k=>k.startsWith(kind+'-'));
    const completed=keys.filter(k=>{
      const row=data.completions[course+':'+k];
      return row?.done&&!row.deleted;
    }).length;
    return completed<keys.length?[{course,completed,total:keys.length}]:[];
  });
  const best=paths.sort((a,b)=>b.completed/b.total-a.completed/a.total||a.total-b.total)[0];
  return best?names[best.course]+' · '+best.completed+' / '+best.total+' '+kind:'';
}

// Keep rotation inside this fitting. The floating Bit and its saved outfit stay independent.
function turntable(body,dialog,bit,rank,auto=false){
  const canvas=$('canvas',body),still=$('.outfit-stage img',body),spin=$('[data-spin]',body);
  const tau=2*Math.PI;
  let draw,frame,drag,turn,yaw=0,ids=[],start=0;
  function labelSpin(){
    spin.textContent=turn?'Stop':bit.moving?'360°':'Turn';
    spin.setAttribute('aria-label',turn?'Stop rotation':bit.moving?'Rotate Bit 360°':'Turn Bit 90°');
  }
  function render(time){
    frame=0;
    if(!dialog.open||!draw)return;
    const move=bit.moving,t=move?time/1000:0;
    if(turn){
      const f=move?Math.min(1,Math.max(0,(time-turn.start)/1800)):1;
      yaw=turn.from+tau*(.5-.5*Math.cos(Math.PI*f));
      if(f===1){yaw=turn.from;turn=null;labelSpin()}
    }
    const phase=Math.min(1,Math.max(0,(time-start)/700));
    draw(t,'idle',0,yaw+.055-(move?.07*Math.sin(t*1.39):0),false,0,0,move&&!drag&&!turn&&phase<1?'hug':'',phase,0,ids.join(' '),false,null,false,rank||bit.dataset.stage);
    if(move)frame=requestAnimationFrame(render);
  }
  const request=()=>{if(!frame)frame=requestAnimationFrame(render)};
  function setAngle(radians){
    turn=null;labelSpin();
    yaw=((radians%tau)+tau)%tau;
    canvas.setAttribute('aria-valuenow',String(Math.round(yaw*360/tau)%360));
    request();
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,yaw};
    setAngle(yaw);
  };
  canvas.onpointermove=e=>{
    if(drag?.id===e.pointerId)setAngle(drag.yaw+(e.clientX-drag.x)*tau/canvas.clientWidth);
  };
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    setAngle(yaw+delta*(e.deltaMode===0?.009:.16));
  },{passive:false});
  canvas.onkeydown=e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    const delta={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
    if(!delta&&e.key!=='Home'&&e.key!=='End')return;
    e.preventDefault();
    setAngle(delta?yaw+delta*tau/12:e.key==='End'?359*tau/360:0);
  };
  spin.onclick=()=>{
    if(!bit.moving){setAngle(yaw+tau/4);return}
    if(turn){setAngle(yaw);return}
    turn={start:performance.now(),from:yaw};
    labelSpin();
    request();
  };
  const path='./bit-flight.js';
  import(path).then(({model})=>{
    if(!dialog.open)return;
    draw=model(canvas);
    if(!draw)return;
    canvas.hidden=spin.hidden=false;still.hidden=true;
    setAngle(0);
    if(auto&&bit.moving)spin.click();
  }).catch(()=>{ /* The locally rendered outfit photo stays available. */ });
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const changeMotion=()=>setAngle(yaw);
  motion.addEventListener('change',changeMotion);
  dialog.addEventListener('close',()=>{
    cancelAnimationFrame(frame);
    motion.removeEventListener('change',changeMotion);
    draw?.dispose();
  },{once:true});
  return selection=>{
    ids=selection;
    start=performance.now();
    if(draw)request();
    else still.src=picture(ids.at(-1)||'rank-'+(rank||bit.dataset.stage||'baby'));
  };
}


const stage=`<div class="outfit-stage">
      <canvas hidden role="slider" tabindex="0" aria-label="Rotate Bit" aria-description="Drag sideways, scroll, or use the arrow keys. Home faces forward." aria-valuemin="0" aria-valuemax="359" aria-valuenow="0"></canvas>
      <img alt="Bit’s outfit" />
      <button hidden data-spin title="Rotate Bit" aria-label="Rotate Bit 360°">360°</button>
    </div>`;

export function showPiece(dialog,bit,id,rank){
  const body=$('.practice-body',dialog);
  dialog.classList.add('show-piece');
  body.innerHTML=stage;
  const draw=turntable(body,dialog,bit,rank,true);
  draw(id?[id]:rank===bit.dataset.stage?(bit.dataset.wear||'').split(' ').filter(Boolean):[]);
}

export function collection(dialog,awards,bit,wear){
  const body=$('.practice-body',dialog);
  dialog.classList.add('collection');
  body.innerHTML=`<section class="fitting">
    ${stage}
    <div class="outfit-tools"><strong>Bit’s wardrobe</strong> <span class="piece-count"></span>
      <p role="status">Mix up to five pieces. Drag or scroll on Bit to turn.</p>
      <div><button class="plain" data-clear hidden>Clear preview</button>
      <button class="plain" data-reset>Reset outfit</button></div>
    </div></section>
    <div class="filter"><select aria-label="Filter accessories">
     <option value="">All accessories</option><option value="earned">Unlocked</option>
     <option value="recent">Recently unlocked</option><option value="worn">Equipped</option>
     <option value="legendary">Legendary</option>
     ${Object.entries(slots).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}
    </select><small></small></div>
    <div class="trophies"></div>`;
  const list=$('.trophies',dialog),filter=$('select',body),message=$('[role=status]',body);
  const worn=()=>bit.dataset.wear.split(' ').filter(Boolean);
  const all=new Set(awards.map(a=>a.id));
  const render=turntable(body,dialog,bit);
  const clear=$('[data-clear]',body);
  let trying=[];
  function refresh(){
    const preview=outfit([...worn(),...trying],all);
    trying=trying.filter(id=>preview.includes(id));
    $('.piece-count',body).textContent=preview.length+' / '+outfitLimit;
    clear.hidden=!trying.length;
    render(preview);
    show();
  }
  function show(){
    const f=filter.value,scroll=list.scrollTop;
    $('.filter small',body).textContent=awards.filter(a=>a.earned).length+' / '+awards.length+' unlocked';
    list.innerHTML='';
    const choices=items.map(item=>{
      const award=awards.find(a=>a.id===(item.parent||item.id));
      return {...award,...item,legacy:!!item.parent};
    }).filter(i=>!f||i.slot===f||(f==='earned'&&i.earned)||(f==='legendary'&&i.legendary)||(f==='recent'&&i.at&&!i.legacy)||(f==='worn'&&worn().includes(i.id)));
    choices.sort((a,b)=>b.at-a.at||Number(a.legacy)-Number(b.legacy));
    for(const item of f==='recent'?choices.slice(0,8):choices){
      const b=document.createElement('button');
      const on=worn().includes(item.id);
      if(item.earned){b.dataset.wear=item.id;b.setAttribute('aria-pressed',String(on))}
      else{
        b.dataset.preview=item.id;
        b.setAttribute('aria-pressed',String(trying.includes(item.id)));
      }
      b.dataset.tone=item.legendary?'violet':({hello:'mint',safe:'peach',glasses:'peach',manual:'sky',hoodie:'violet',shell:'violet'})[item.id]||tones[item.slot];
      b.classList.toggle('trying',trying.includes(item.id));
      const unit=units[item.metric]||(Object.hasOwn(original,item.metric)?'activities':'');
      const progress=item.progress+(unit&&item.goal>1?' '+unit:'');
      const date=item.at?past.format(item.at):'';
      const detail=evidence(item);
      const status=item.earned?'Unlocked'+(date?' · '+date:' · Pending sync'):'Locked';
      b.innerHTML=`<span class="token"><img alt="" width="232" height="208" src="${picture(item.id)}"></span>
        <span class="reward-info"><strong>${item.legacy?'Classic · ':''}${item.name}</strong>
        <small>${item.description}</small>
        <small class="reward-meter">${progress}</small>
        <i class="reward-track" aria-hidden="true"><i style="width:${100*item.value/item.goal}%"></i></i>
        ${detail?`<small>${detail}</small>`:''}<small>${status}</small></span>
        <span class="reward-name">${item.wear}<small>${on?'Equipped':item.earned?'Equip':trying.includes(item.id)?'Trying on':'Preview'}</small></span>`;
      b.onclick=()=>{
        const selected=trying.includes(item.id);
        if(!on&&!selected&&!outfit([...worn(),...trying,item.id],all).includes(item.id)){
          message.textContent='All five spots are full. Remove a piece or choose another in the same category.';
          return;
        }
        if(!item.earned){
          trying=selected?trying.filter(id=>id!==item.id):[...trying,item.id];
          message.textContent=selected?item.wear+' removed.':item.wear+' · Preview only. '+item.description+'.';
        }else{
          const keep=outfit([...trying,item.id],all);
          trying=trying.filter(id=>keep.includes(id));
          wear(item.id);
          message.textContent=item.wear+(on?' removed.':' equipped.');
        }
        refresh();
        $('[data-wear="'+item.id+'"],[data-preview="'+item.id+'"]',list)?.focus({preventScroll:true});
      };
      list.append(b);
    }
    if(!list.childElementCount)list.textContent='No accessories here yet.';
    list.scrollTop=scroll;
  }
  filter.onchange=()=>{list.scrollTop=0;show()};
  clear.onclick=()=>{trying=[];message.textContent='Back to your equipped outfit.';refresh()};
  $('[data-reset]',dialog).onclick=()=>{trying=[];wear('');message.textContent='Back to Bit’s original look.';refresh()};
  let snapshot;
  const update=()=>{
    if(!dialog.open)return;
    const current=JSON.stringify([awards.map(a=>[a.value,a.at]),worn()]);
    if(snapshot===current)return;
    snapshot=current;
    trying=trying.filter(id=>{
      const item=items.find(i=>i.id===id);
      return !awards.some(a=>a.earned&&a.id===(item.parent||id));
    });
    refresh();
  };
  events.addEventListener('change',update);
  dialog.addEventListener('close',()=>events.removeEventListener('change',update),{once:true});
  update();
}
