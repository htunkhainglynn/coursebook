import {scenery,themes} from './scenery.js';
import {moves} from './journey-rules.js';
import {vector} from './bit.js';
import {h} from './timer.js';

const poses={jet:'soar',portal:'spin',float:'wave',clones:'dance',rebuild:'hug',nova:'spin',terminal:'lecture',burst:'lecture'};
const tau=2*Math.PI;
// The preview owns one renderer. Copies use the current frame, including the outfit.
export function perform(bit,preset,title,after=()=>{}){
  if(!bit.moving||document.querySelector('dialog[open]')){after();return}
  const dialog=document.createElement('dialog');
  dialog.className='performance';
  dialog.setAttribute('aria-label',title);
  dialog.innerHTML=`<canvas></canvas><strong>${h(title)}</strong><button>Skip animation</button><span></span>`;
  const w=innerWidth,height=innerHeight,side=Math.min(w*.78,height*.54,510);
  const stage=scenery(w,height,height*.68+side*.19,side,themes[Math.floor(Math.random()*themes.length)]);
  const screen=dialog.querySelector('canvas'),label=dialog.querySelector('span');
  screen.width=stage.width;screen.height=stage.height;
  dialog.prepend(stage);
  document.body.append(dialog);
  dialog.showModal();
  const ctx=screen.getContext('2d');
  ctx.scale(screen.width/w,screen.height/height);
  const canvas=document.createElement('canvas');
  let draw,frame,start,fallback;
  bit.dismiss(true);
  const music=new Audio();
  if(!bit.muted&&!bit.playingVideo&&navigator.onLine){
    music.src=new URL('./bit-music/'+['bounce','island','sparkle'][Math.floor(Math.random()*3)]+'.mp3',import.meta.url).href;
    music.play().catch(()=>{});
  }
  const close=()=>dialog.close();
  dialog.querySelector('button').onclick=close;
  const pause=()=>{if(document.hidden)close()};
  document.addEventListener('visibilitychange',pause);
  dialog.onclose=()=>{
    document.removeEventListener('visibilitychange',pause);
    music.pause();cancelAnimationFrame(frame);draw?.dispose();dialog.remove();
    after();
  };
  function paint(now){
    if(!dialog.open)return;
    if(!bit.moving){close();return}
    if(bit.playingVideo||bit.muted)music.pause();
    start??=now;
    const time=Math.max(0,now-start)/1300;
    const move=preset.steps[Math.floor(time)];
    if(!move){close();return}
    const t=time%1,pulse=Math.sin(t*Math.PI),wave=Math.sin(t*tau);
    const name=move==='transform'?'Mastery unlocked':moves[move];
    if(label.textContent!==name)label.textContent=name;
    ctx.clearRect(0,0,w,height);
    let x=w/2,y=height*.66,size=side;
    if(['jet','soar','acro','double','flip','float','nova'].includes(move)){
      y-=height*pulse*(move==='float'?.19:.36);
      if(move==='jet'||move==='soar')x+=wave*w*.25;
    }
    if(move==='moonwalk')x-=wave*w*.19;
    if(move==='tumble')y+=pulse*height*.14;
    if(move==='portal'||move==='nova'||move==='transform'){
      for(let i=0;i<5;i++){
        ctx.beginPath();ctx.arc(x,y,size*(.25+i*.049)*pulse,0,tau);
        ctx.strokeStyle=['#ff92ae','#ffe892','#76ffcd','#86ecff','#dc90ff'][i];ctx.lineWidth=4;ctx.stroke();
      }
      size*=move==='portal'?1-.93*pulse:1+.2*pulse;
      if(move==='transform'){
        ctx.save();
        ctx.globalAlpha=pulse;
        ctx.fillStyle='#fffce8';
        for(let k=0;k<16;k++){
          const angle=k*tau/16+t;
          ctx.save();ctx.translate(x,y);ctx.rotate(angle);
          ctx.fillRect(0,size*.34,3,size*.34*pulse);ctx.restore();
        }
        ctx.restore();
      }
    }
    for(let i=0;i<42;i++){
      const u=(t+i*.754)%1,a=i*2.4;
      const radius=side*(move==='rebuild'?.79*(1-t):move==='burst'?.8*t:.23+u*.47);
      const px=x+Math.sin(a)*radius,py=y+Math.cos(a)*radius;
      ctx.fillStyle=['#ff9fc8','#fcda65','#73ffed','#fff'][i%4];
      ctx.globalAlpha=Math.sin(u*Math.PI);
      if(move==='terminal'||preset.effect==='Hearts'){
        ctx.font='bold 18px monospace';
        ctx.fillText(move==='terminal'?String(i%2):'♥',px,move==='terminal'?height*u:py);
      }else if(move==='jet'){
        ctx.fillRect(x+Math.sin(a)*size*.12,y+size*(.19+u*.26),5,10);
      }else if(preset.effect==='Pixels'||['burst','rebuild'].includes(move))ctx.fillRect(px,py,7,7);
      else if(preset.effect==='Aurora'){
        ctx.globalAlpha*=.18;ctx.beginPath();ctx.arc(px,py,22,0,tau);ctx.fill();
      }else{ctx.fillRect(px-6,py,14,2);ctx.fillRect(px,py-6,2,14)}
    }
    ctx.globalAlpha=move==='rebuild'?Math.min(1,t*2):1;
    if(draw){
      const changing=move==='transform';
      draw(now/1000,'idle',0,changing?tau*t*t*(3-2*t):0,false,0,0,changing?'heart':poses[move]||move,t,0,changing&&t<.5?'':preset.wear.join(' '),false,'encore',false,changing&&t<.5?preset.from:preset.rank||bit.dataset.stage,bit.hasAttribute('data-lab'));
    }
    const source=draw?canvas:fallback;
    if(source){
      ctx.save();ctx.translate(x,y);
      if(!draw)ctx.rotate(['flip','spin','double','acro'].includes(move)?t*tau*(move==='double'?2:1):wave*.27);
      if(move==='clones')for(const s of [-1,1])ctx.drawImage(source,s*size*.445-size*.27,-size*.42,size*.54,size*.426);
      ctx.drawImage(source,-size*.5,-size*.394,size,size*.788);
      ctx.restore();
    }
    frame=requestAnimationFrame(paint);
  }
  const modulePath='./bit-flight.js';
  import(modulePath).then(m=>{
    if(!dialog.open)return;
    draw=m.model(canvas);
    if(!draw)throw Error();
    paint(performance.now());
  }).catch(()=>{
    const img=new Image();
    img.onload=()=>{fallback=img;paint(performance.now())};
    img.onerror=close;
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(vector.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="260" height="205" '));
  });
}
