import {items,slots,outfit} from './awards.js';
import {svgFor,gear} from './gear.js';
import {$} from './timer.js';
export function collection(dialog,awards,bit,wear){
  const body=$('.practice-body',dialog);
  dialog.classList.add('collection');
  body.innerHTML=`<section class="fitting"><canvas aria-label="Bit’s outfit"></canvas>
    <div><p role="status">Choose a reward to see it on Bit.</p>
    <button class="plain" data-reset>Reset outfit</button></div></section>
    <div class="filter"><label>Show <select aria-label="Filter accessories">
     <option value="">All accessories</option><option value="earned">Unlocked</option>
     <option value="recent">Recently unlocked</option><option value="worn">Equipped</option>
     ${Object.entries(slots).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}
    </select></label><small>${awards.filter(a=>a.earned).length} / ${awards.length} achievements</small></div>
    <div class="trophies"></div>`;
  const list=$('.trophies',dialog),filter=$('select',dialog),message=$('[role=status]',body);
  const canvas=$('canvas',body);
  const worn=()=>bit.dataset.wear.split(' ').filter(Boolean);
  let preview=worn(),draw,frame,run=0;
  const render=time=>{
    if(!dialog.open)return;
    const move=bit.moving;
    const t=move?time/1000:0;
    draw(t,'idle',.075*Math.sin(t*2),.25*Math.sin(t*1.7),false,0,0,move&&time-run<1200?'hug':'',Math.min(1,(time-run)/1200),0,preview.join(' '),false);
    if(move)frame=requestAnimationFrame(render);
  };
  const refresh=()=>{
    cancelAnimationFrame(frame);run=performance.now();
    if(draw)frame=requestAnimationFrame(render);
    else{
      const svg=bit.sprite.querySelector('svg').cloneNode(true);
      svg.style.transform='';
      for(const node of svg.querySelectorAll('.garment'))node.remove();
      for(const item of gear.filter(i=>preview.includes(i.id))){
        const [x,y,,w]=item.anchor;
        const image=document.createElementNS('http://www.w3.org/2000/svg','image');
        image.setAttribute('href',item.src);
        image.setAttribute('width',String(41*w));image.setAttribute('height',String(20.5*w));
        image.setAttribute('x',String(130+41*x-w*20.5));image.setAttribute('y',String(102-41*y-w*10.25));
        if(item.slot==='pack')svg.prepend(image);else svg.append(image);
      }
      const ctx=canvas.getContext('2d');
      if(!ctx)return;
      const img=new Image();
      img.onload=()=>{ctx.clearRect(0,0,300,150);ctx.drawImage(img,55,0,190,150)};
      img.src='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
    }
  };
  const path='./bit-flight.js';
  import(path).then(({model})=>{
    if(!dialog.open)return;
    draw=model(canvas);refresh();
  }).catch(refresh);
  const rerender=()=>{if(draw&&!bit.moving)refresh()};
  addEventListener('bit-texture',rerender);
  dialog.addEventListener('close',()=>{cancelAnimationFrame(frame);draw?.dispose();removeEventListener('bit-texture',rerender)});
  const all=new Set(awards.map(a=>a.id));
  function show(){
    const f=filter.value;
    list.innerHTML='';
    const choices=items.map(item=>{
      const award=awards.find(a=>a.id===(item.parent||item.id));
      return {...award,...item,legacy:!!item.parent};
    }).filter(i=>!f||i.slot===f||(f==='earned'&&i.earned)||(f==='recent'&&i.at&&!i.legacy)||(f==='worn'&&worn().includes(i.id)));
    choices.sort((a,b)=>b.at-a.at||Number(a.legacy)-Number(b.legacy));
    for(const item of f==='recent'?choices.slice(0,8):choices){
      const b=document.createElement('button');
      const on=worn().includes(item.id);
      if(item.earned)b.dataset.wear=item.id;else b.dataset.preview=item.id;
      if(item.earned)b.setAttribute('aria-pressed',String(on));
      const date=item.at?new Date(item.at).toLocaleDateString():'';
      b.innerHTML=`<span class="token">${item.legacy?'Bit':svgFor(item.id)}</span>
       <span>${item.legacy?'Classic · ':''}${item.name}<small>${item.description}</small>
       <small>${item.earned?'Unlocked · '+date:item.progress+' · Locked'}</small></span>
       <span>${item.wear}<small>${on?'Equipped':item.earned?'Equip':'Preview'}</small></span>`;
      b.onclick=()=>{
        if(!item.earned){
          preview=outfit([...worn(),item.id],all);
          message.textContent='Preview · '+item.wear+'. '+item.description+'.';
        }else{
          wear(item.id);preview=worn();
          message.textContent=item.wear+(on?' removed.':' equipped.');
          const scroll=list.scrollTop;show();list.scrollTop=scroll;
          $('[data-wear="'+item.id+'"]',list)?.focus({preventScroll:true});
        }
        refresh();
      };
      list.append(b);
    }
    if(!list.childElementCount)list.textContent='No accessories here yet.';
  }
  filter.onchange=show;
  $('[data-reset]',dialog).onclick=()=>{wear('');preview=[];message.textContent='Back to Bit’s original look.';refresh();show()};
  show();
}
