import {items,slots,outfit} from './awards.js';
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
    if(metric==='programs'&&!['cs162','missing'].includes(course))return [];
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

export function collection(dialog,awards,bit,wear){
  const body=$('.practice-body',dialog);
  dialog.classList.add('collection');
  body.innerHTML=`<section class="fitting">
    <div class="outfit-stage"><canvas aria-label="Bit’s outfit"></canvas><img alt="" hidden></div>
    <div><strong>Bit’s wardrobe</strong><p role="status">Try on any reward. Tap an unlocked item to wear it.</p>
    <button class="plain" data-reset>Reset outfit</button></div></section>
    <div class="filter"><select aria-label="Filter accessories">
     <option value="">All accessories</option><option value="earned">Unlocked</option>
     <option value="recent">Recently unlocked</option><option value="worn">Equipped</option>
     <option value="legendary">Legendary</option>
     ${Object.entries(slots).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}
    </select><small></small></div>
    <div class="trophies"></div>`;
  const list=$('.trophies',dialog),filter=$('select',body),message=$('[role=status]',body);
  const canvas=$('canvas',body),still=$('img',body);
  const worn=()=>bit.dataset.wear.split(' ').filter(Boolean);
  let preview=worn(),draw,frame,run=0,trying='';
  const render=time=>{
    if(!dialog.open)return;
    const move=bit.moving,t=move?time/1000:0;
    draw(t,'idle',.04*Math.sin(t*2),.31*Math.sin(t*1.7),false,0,0,move&&time-run<800?'hug':'',Math.min(1,(time-run)/800),0,preview.join(' '),false);
    if(move)frame=requestAnimationFrame(render);
  };
  const refresh=()=>{
    cancelAnimationFrame(frame);run=performance.now();
    canvas.hidden=!draw;still.hidden=!!draw;
    if(draw)frame=requestAnimationFrame(render);
    else still.src=trying||preview.length?picture(trying||preview.at(-1)):sitePath('/bit-icons/icon-192.png');
  };
  refresh();
  const path='./bit-flight.js';
  import(path).then(({model})=>{
    if(dialog.open){draw=model(canvas);refresh()}
  }).catch(refresh);
  const all=new Set(awards.map(a=>a.id));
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
      else b.dataset.preview=item.id;
      b.dataset.tone=item.legendary?'violet':({hello:'mint',safe:'peach',glasses:'peach',manual:'sky',hoodie:'violet',shell:'violet'})[item.id]||tones[item.slot];
      b.classList.toggle('trying',trying===item.id);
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
        <span class="reward-name">${item.wear}<small>${on?'Equipped':item.earned?'Equip':trying===item.id?'Trying on':'Preview'}</small></span>`;
      b.onclick=()=>{
        if(!item.earned){
          trying=trying===item.id?'':item.id;
          preview=trying?outfit([...worn(),trying],all):worn();
          message.textContent=trying?item.wear+' · '+progress+'. '+item.description+'.':'Back to your outfit.';
        }else{
          trying='';wear(item.id);preview=worn();
          message.textContent=item.wear+(on?' removed.':' equipped.');
        }
        refresh();show();
        $('[data-wear="'+item.id+'"],[data-preview="'+item.id+'"]',list)?.focus({preventScroll:true});
      };
      list.append(b);
    }
    if(!list.childElementCount)list.textContent='No accessories here yet.';
    list.scrollTop=scroll;
  }
  filter.onchange=()=>{list.scrollTop=0;show()};
  $('[data-reset]',dialog).onclick=()=>{wear('');trying='';preview=[];message.textContent='Back to Bit’s original look.';refresh();show()};
  let snapshot;
  const update=()=>{
    if(!dialog.open)return;
    const current=JSON.stringify([awards.map(a=>[a.value,a.at]),worn()]);
    if(snapshot===current)return;
    snapshot=current;
    if(awards.some(a=>a.earned&&a.id===trying))trying='';
    preview=trying?outfit([...worn(),trying],all):worn();
    refresh();show();
  };
  events.addEventListener('change',update);
  dialog.addEventListener('close',()=>{cancelAnimationFrame(frame);draw?.dispose();events.removeEventListener('change',update)});
  show();
}
