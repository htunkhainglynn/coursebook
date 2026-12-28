// Paint the venue just once. Only the transparent fireworks layer redraws.
export function scenery(w,h,stageY,width,lab){
  const canvas=document.createElement('canvas');
  canvas.className='bit-scenery';
  const density=Math.min(devicePixelRatio,1.5,Math.sqrt(1800000/(w*h)));
  canvas.width=Math.ceil(w*density);
  canvas.height=Math.ceil(h*density);
  const c=canvas.getContext('2d');
  if(!c)return canvas;
  c.scale(density,density);
  const cx=w/2, horizon=h*.64;
  const unit=Math.max(2,Math.round(Math.min(w/154,h/214)));
  const neon=lab?'#51ffe2':'#ff80d9';
  const lights=[neon,'#ffde8b','#ffa2cb','#91ecff'];
  function gradient(top,bottom,...colors){
    const g=c.createLinearGradient(0,top,0,bottom);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function rect(x,y,a,b,color){
    c.fillStyle=color;
    c.fillRect(x,y,a,b);
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    rect(x-r,y-r,r*2,r*2,g);
  }
  function line(x,y,X,Y,color){
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);
    c.strokeStyle=color;c.stroke();
  }
  const sky=lab?['#100c39','#23317b','#207eac','#76ffe2']:['#1b103f','#542688','#c362bd','#ffc180'];
  rect(0,0,w,horizon,gradient(0,horizon,...sky));
  // Pinprick stars, plus a few larger pixel glints.
  for(let i=0;i<Math.min(400,w*h/1750);i++){
    const x=Math.random()*w,y=Math.random()*horizon*.84;
    const r=i%8===0?unit*.78:1.45;
    rect(x,y,r,r,i%3?'#ffffffa0':'#fffad2');
    if(i%8===0){
      rect(x-r*2,y,r*5,r,'#fff7ccbc');
      rect(x,y-r*2,r,r*5,'#fff7ccbc');
      glow(x,y,unit*5,'#fff1a947');
    }
  }
  const r=Math.min(w*.107,h*.085),mx=w*.71,my=h*.19;
  glow(mx,my,3.3*r,lab?'#75f9ff73':'#ff9a9f99');
  // Crescent and banded sun are made of horizontal pixel rows.
  const disk=gradient(my-r,my+r,'#fffadc',lab?'#89fffd':'#ff8266');
  const pixel=Math.max(1,Math.round(r/19));
  for(let y=-r;y<r;y+=pixel){
    const span=Math.round(Math.sqrt(r*r-y*y)/pixel)*pixel;
    const cut=(y+.29*r)/r;
    const shadow=lab&&Math.abs(cut)<.92?.43*r-r*Math.sqrt(.92**2-cut**2):span;
    if(!lab&&y>0&&Math.floor(y/pixel)%4===0)continue;
    rect(mx-span,my+y,Math.max(0,Math.min(span,shadow)+span),pixel+.5,disk);
  }
  for(let i=0;i<11;i++){
    const x=Math.random()*w,y=h*(.27+.22*Math.random());
    for(let j=0;j<3;j++)rect(x+unit*j*4,y-unit*2*j,unit*(23-7*j),unit*2,lab?'#a3eaff33':'#ffd7e343');
  }

  // Layered towers, windows and rooftop beacons framing the open stage.
  for(let layer=0;layer<3;layer++){
    const color=['#433e92a6','#231e5ee6','#141036'][layer];
    for(let x=-unit*4;x<w;){
      const cols=3+Math.floor(Math.random()*5),a=(3*cols+1)*unit;
      const edge=Math.min(1,Math.abs(x+a/2-cx)/cx);
      const top=horizon-h*(.025+(.23-.054*layer)*(.47+Math.random()*.55)*(.48+.71*edge));
      rect(x,top,a,horizon-top,color);
      rect(x,top,a,unit,neon+'66');
      if(Math.random()<.38){
        rect(x+a*.24,top-unit*3,a*.5,unit*3,color);
        rect(x+a*.5,top-unit*9,unit,unit*8,color);
        rect(x+a*.5,top-unit*9,unit,unit,'#ffb2db');
      }
      for(let y=top+unit*2;y<horizon-unit;y+=unit*3){
        for(let j=0;j<cols;j++){
          if(Math.random()<.46)rect(x+unit*(1+3*j),y,unit*1.65,unit,lights[(j+layer)%4]+['40','85','be'][layer]);
        }
      }
      x+=a+unit;
    }
  }
  rect(0,horizon,w,h-horizon,gradient(horizon,h,'#43257b','#201345','#110f30'));
  for(let i=-18;i<=18;i++)line(cx+i*w/44,horizon,cx+i*w/7,h,neon+'66');
  for(let i=0;i<12;i++){
    const y=horizon+(h-horizon)*(i/11)**2;
    line(0,y,w,y,neon+'66');
  }
  rect(0,horizon,w,2,neon);
  const radius=Math.min(w*.445,width*.99);
  c.save();
  c.translate(cx,stageY);c.scale(1,.24);
  glow(0,0,radius*1.4,neon+'85');
  /** @type {[number,number,string][]} */
  const rings=[[1,48,'#180f40'],[1,32,neon],[1,22,'#2e2075'],[1,0,neon],[.98,0,'#3d2689'],[.9,0,'#ffe3fa'],[.89,0,'#6652be']];
  for(const [size,y,color] of rings){
    c.beginPath();c.arc(0,y,radius*size,0,Math.PI*2);
    c.fillStyle=color;c.fill();
  }
  glow(0,0,radius,'#cebaffeb');
  c.restore();
  for(let i=1;i<24;i++){
    const a=i*Math.PI/24;
    rect(cx+radius*Math.cos(a)-2,stageY+radius*.24*Math.sin(a)+2,4,3,lights[i%4]);
  }
  return canvas;
}
