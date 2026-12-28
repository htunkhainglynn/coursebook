import {scenery} from './scenery.js';

// A victory begins at Bit's current dock. The flight, poses and particles
// share the same animation clock, so a slow frame can't put them out of step.
const tau=Math.PI*2;
const colors=['#ff619f','#ffda65','#97fcff','#76ffc1','#ffd7fb'];
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
export const duration=5000;
const beats=[0,950,2090,3240,4540,duration];

export function encore(win,sprite,stage,origin,finish,{theme,groove,trick,exclamation}){
  const poses=['lecture',groove,trick,'soar','lecture'];
  const w=innerWidth,h=innerHeight;
  const target=stage.getBoundingClientRect();
  const width=Math.min(328,w*.67,h*.39);
  const startX=origin.left+origin.width/2,startY=origin.top+origin.height/2;
  const endX=target.left+target.width/2,endY=target.top+target.height/2;
  const side=startX<w/2?1:-1;
  const cx=w/2,cy=h/2,floor=h*.68;
  const span=Math.min(w*.32,(w-width*.8)/2-6);
  const sky=document.createElement('div');
  sky.className='bit-sky bit-show';
  sky.setAttribute('aria-hidden','true');
  const canvas=document.createElement('canvas');
  const density=Math.min(devicePixelRatio,1.5,Math.sqrt(1600000/(w*h)));
  canvas.width=Math.round(w*density);
  canvas.height=Math.round(h*density);
  const ctx=canvas.getContext('2d');
  ctx?.scale(density,density);
  sky.dataset.theme=theme;
  sky.dataset.groove=groove;
  sky.dataset.trick=trick;
  const stageY=floor+width*.29;
  const backdrop=scenery(w,h,stageY,width,theme);
  sky.append(backdrop,canvas,sprite);
  for(const layer of [backdrop,canvas]){
    layer.animate([{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.89},{opacity:0}],{duration,fill:'both'});
  }
  win.append(sky);
  sprite.style.width=target.width+'px';

  function path(ms){
    const i=beats.findIndex(end=>end>ms);
    const part=i<0?4:i-1;
    const t=(ms-beats[part])/(beats[part+1]-beats[part]);
    const u=ease(t),arc=Math.sin(t*Math.PI);
    let x=cx,y=floor,size=width,tilt=0;
    if(part===0){
      x=mix(startX,cx,u);
      size=mix(origin.width,width,u);
      y=mix(startY,floor,u)-Math.min(startY*.6,h*.27)*arc*arc;
      tilt=side*.34*Math.sin(t*tau);
    }else if(part===1){
      const stride=groove==='shuffle'?.28:groove==='disco'?.055:.11;
      x+=side*width*stride*arc*Math.sin(t*tau*2);
      y-=width*.065*Math.abs(Math.sin(t*tau*2));
    }else if(part===2){
      const lift=trick==='flip'?.52:trick==='spin'?.21:trick==='dab'?0:-.048;
      y-=width*lift*arc;
      tilt=.08*Math.sin(tau*t);
    }else if(part===3){
      // Sweep a sideways figure eight and hover in the middle before landing.
      x+=side*span*Math.sin(tau*u);
      y=mix(floor,cy,u)-h*.27*Math.sin(Math.PI*u)+h*.11*Math.sin(2*tau*u);
      size*=1-.4*arc;
      tilt=side*.44*Math.sin(tau*u);
    }else{
      size=mix(width,target.width,u);
      x=mix(cx,endX,u);
      y=mix(cy,endY,u);
    }
    return {x,y,size,tilt,pose:poses[part],t};
  }
  const frames=Array.from({length:151},(_,i)=>{
    const {x,y,size,tilt}=path(i*duration/150);
    return {transform:`translate3d(${x-target.width/2}px,${y-target.height/2}px,0) rotate(${tilt}rad) scale(${size/target.width})`};
  });
  const flight=sprite.animate(frames,{duration,fill:'both'});
  flight.onfinish=finish;
  const bursts=[
    [120,.24,.25],[340,.78,.32],[710,.53,.16],[1250,.16,.48],[1710,.84,.46],
    [2170,.30,.23],[2610,.71,.26],[3100,.5,.39],[3580,.18,.27],[3890,.82,.25],
    [4260,.28,.56],[4390,.73,.53]
  ];
  const radius=Math.min(176,w*.245,h*.2);
  function sparkle(x,y,r){
    ctx.beginPath();
    ctx.moveTo(x,y-r);
    ctx.quadraticCurveTo(x,y,x+r*.78,y);
    ctx.quadraticCurveTo(x,y,x,y+r);
    ctx.quadraticCurveTo(x,y,x-r*.78,y);
    ctx.quadraticCurveTo(x,y,x,y-r);
    ctx.fill();
  }
  function fireworks(ms){
    if(!ctx)return;
    ctx.clearRect(0,0,w,h);
    // Soft beams pivot on either side of the stage.
    for(const sign of [-1,1]){
      ctx.save();
      ctx.translate(cx+sign*w*.45,h*.67);
      ctx.rotate(-sign*(.37+.28*Math.cos(ms/520)));
      const beam=ctx.createLinearGradient(0,0,0,-h*.7);
      beam.addColorStop(0,'#e8fcff9c');
      beam.addColorStop(.35,'#ffecff30');
      beam.addColorStop(1,'#f5efff00');
      ctx.fillStyle=beam;
      ctx.beginPath();
      ctx.moveTo(-4,0);ctx.lineTo(-h*.105,-h*.7);
      ctx.lineTo(h*.105,-h*.7);ctx.lineTo(4,0);
      ctx.fill();ctx.restore();
    }
    // Concentric sparks slow as they open, then fall under gravity.
    bursts.forEach(([start,x,y],index)=>{
      const age=(ms-start)/1100;
      if(age<0||age>=1)return;
      const rise=1-(1-age)**3;
      ctx.save();
      ctx.translate(w*x,h*y+radius*.45*age*age);
      ctx.globalAlpha=Math.min(1,(1-age)*1.7);
      for(let j=0;j<32;j++){
        const angle=tau*j/32+index;
        const r=radius*rise*(j%2?.62:1)*(1+.095*Math.sin(j*23));
        const heart=index===2||index===9;
        const dx=heart?Math.sin(angle)**3:Math.cos(angle);
        const dy=heart?(-13*Math.cos(angle)+5*Math.cos(2*angle)+2*Math.cos(3*angle)+Math.cos(4*angle))/16:Math.sin(angle);
        const length=Math.min(r,radius*.26*(1-age)**2);
        ctx.strokeStyle=colors[(index+(j%2)*2)%colors.length];
        ctx.lineWidth=(j%2?3:4)*(1-age*.68);
        ctx.lineCap='round';
        ctx.beginPath();
        ctx.moveTo(dx*(r-length),dy*(r-length));
        ctx.lineTo(dx*r,dy*r);
        ctx.stroke();
        if(j%4===0){
          ctx.fillStyle=colors[(index+1)%colors.length];
          sparkle(dx*r*1.2,dy*r*1.2,5+3*Math.sin(angle+age*16));
        }
      }
      ctx.restore();
    });
    if(ms>3240||ms<950){
      for(let j=1;j<24;j++){
        const then=ms-j*16;
        if(then<0||then<3240&&ms>3240)break;
        const {x,y,size}=path(then);
        const r=(1-j/24)*9;
        ctx.save();
        ctx.translate(x+Math.sin(j*7)*size*.15,y+Math.cos(j*12)*size*.11);
        ctx.rotate(j+ms/240);
        ctx.globalAlpha=1-j/24;
        ctx.fillStyle=colors[j%colors.length];
        sparkle(0,0,r);
        ctx.restore();
      }
    }
    // Small two-sided streamers descend through the floor routine.
    if(ms>900&&ms<3700){
      const t=(ms-900)/2800;
      ctx.save();
      ctx.globalAlpha=Math.min(1,5*t,5*(1-t))*.82;
      for(let i=0;i<36;i++){
        const x=w*(.5+.46*Math.sin(14*i)) + Math.cos(i+t*12)*22;
        const y=h*(t*1.12-.2+.25*Math.sin(i*6.5));
        ctx.fillStyle=colors[i%colors.length];
        if(i%3===0)sparkle(x,y,6);
        else{
          ctx.save();
          ctx.translate(x,y);ctx.rotate(i+t*8);
          ctx.fillRect(-4,-2,8,4*Math.cos(i+t*18));
          ctx.restore();
        }
      }
      ctx.restore();
    }
    const glow=Math.min(1,Math.max(0,(ms-600)/350),Math.max(0,(3500-ms)/260));
    if(glow){
      ctx.save();
      ctx.globalAlpha=glow;
      ctx.translate(cx,floor+width*.29);
      ctx.scale(1,.16);
      const light=ctx.createRadialGradient(0,0,0,0,0,width*.55);
      light.addColorStop(0,'#15084cce');light.addColorStop(1,'#15084c00');
      ctx.fillStyle=light;
      ctx.beginPath();ctx.arc(0,0,width*.55,0,tau);ctx.fill();
      ctx.restore();
    }
  }
  let lastPaint=-100;
  return {
    exclamation,
    frame(){
      const ms=Math.min(duration,Number(flight.currentTime)||0);
      const pose=path(ms);
      if(ms-lastPaint>=30){fireworks(ms);lastPaint=ms}
      if(sky.dataset.pose!==pose.pose)sky.dataset.pose=pose.pose;
      return pose;
    },
    stop(){
      flight.onfinish=null;
      flight.cancel();
      stage.append(sprite);
      sprite.style.width='';
      sky.remove();
    }
  };
}
