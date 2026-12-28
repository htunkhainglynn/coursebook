// Each palette supplies a sky, a stage rim and the three floor colors.
const venues={
  moon:{sky:['#100c39','#23317b','#207eac','#76ffe2'],neon:'#51ffe2',floor:['#43257b','#201345','#110f30']},
  sunset:{sky:['#1b103f','#542688','#c362bd','#ffc180'],neon:'#ff80d9',floor:['#43257b','#201345','#110f30']},
  candy:{sky:['#7044cf','#cb79db','#ffa3cf','#ffdfbd'],neon:'#ffeb94',floor:['#cb519d','#993e99','#50226e']},
  orbit:{sky:['#09062e','#221563','#5724b5','#f167d8'],neon:'#a4eeff',floor:['#653ace','#251458','#0b0b32']},
  island:{sky:['#4f238f','#f56290','#ffbb6e','#fc8ab6'],neon:'#ffdaad',floor:['#198aa5','#244481','#1a1745']},
  grove:{sky:['#112452','#075466','#26a593','#dfff92'],neon:'#aeff90',floor:['#368d88','#115367','#0d243e']}
};
export const themes=Object.keys(venues);

// Paint the venue just once. Only the transparent fireworks layer redraws.
export function scenery(w,h,stageY,width,theme){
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
  const {neon,sky,floor}=venues[theme];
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
  // The same little pixel smile appears in each of the four storybook skies.
  function smile(x,y,s){
    for(const side of [-1,1]){
      rect(x+(side*3-.5)*s,y-s,s,2*s,'#321750');
      rect(x+(side*4-1)*s,y+s,2*s,s,'#ff779c');
      rect(x+(side-.5)*s,y+s,s,s,'#431d61');
    }
    rect(x-.5*s,y+2*s,s,s,'#431d61');
  }
  function oval(x,y,rx,ry,color){
    c.fillStyle=color;
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
  }
  function candy(){
    const size=Math.min(w*.38,h*.29),base=h*.42;
    const rainbow=['#ff649d','#ffa85a','#fff383','#74f1ba','#70caff','#b186fe'];
    rainbow.forEach((color,i)=>{
      c.strokeStyle=color;c.lineWidth=size*.083;
      c.beginPath();c.arc(cx,base,size*(1-i*.08),Math.PI,Math.PI*2);c.stroke();
    });
    c.lineWidth=1;
    function cloud(x,y,r,face){
      for(const dy of [.13,0]){
        const color=dy?'#d6afff':'#fff6fd';
        for(const side of [-1,1])oval(x+side*r*.65,y+dy*r,r*.51,r*.49,color);
        oval(x,y+(.04+dy)*r,r*.88,r*.51,color);
        oval(x,y+(-.32+dy)*r,r*.68,r*.66,color);
      }
      if(face)smile(x,y-r*.11,r*.105);
    }
    cloud(cx-size*.84,base,size*.4,true);
    cloud(cx+size*.84,base,size*.4,true);
    for(let i=0;i<2;i++){
      for(let x=0;x<w+size;x+=size*.53)cloud(x,horizon+size*(.04+i*.24-.13*Math.cos(x/size*3)),size*.51,false);
    }
    for(let i=0;i<9;i++){
      const x=w*(i+.5)/9,y=h*(.12+.12*Math.sin(7*i)**2);
      const p=unit*1.42;
      ['0110110','1111111','1111111','0111110','0011100','0001000'].forEach((row,j)=>{
        for(let k=0;k<7;k++)if(row[k]==='1')rect(x+(k-3)*p,y+j*p,p+.4,p+.4,i%2?'#ffe5ef':'#ff659f');
      });
    }
  }
  function orbit(){
    const r=Math.min(w*.115,h*.09),x=w*.68,y=h*.245;
    for(let j=0;j<4;j++){
      const a=w*(j+.12)/4,b=h*(.11+.2*(j%2));
      line(a,b,a+w*.09,b-h*.06,'#c8eaff9a');
      glow(a,b,unit*4,'#b3edff');rect(a,b,unit,unit,'#fff');
    }
    glow(x,y,r*2.5,'#ff83ea99');
    c.save();c.translate(x,y);c.rotate(-.32);
    for(const front of [false,true]){
      c.beginPath();c.ellipse(0,0,r*1.66,r*.32,0,front?0:Math.PI,front?Math.PI:2*Math.PI);
      c.strokeStyle='#ffe191';c.lineWidth=r*.15;c.stroke();
      if(front)break;
      oval(0,0,r,r,gradient(-r,r,'#ffeab6','#ff8a94','#d946a6'));
      smile(0,-r*.2,r*.16);
    }
    c.restore();
    oval(w*.19,h*.34,r*.46,r*.46,gradient(h*.34-r*.5,h*.34+r*.5,'#befeff','#18c2ff','#5d4ac7'));
    // Rolling violet lunar surface and craters.
    for(let i=0;i<3;i++){
      for(let a=0;a<w;a+=unit){
        const b=horizon-h*(.11-i*.032+.028*Math.sin(a/h*14+i*1.8));
        rect(a,b,unit,horizon-b,['#844ad1','#512693','#271750'][i]);
      }
    }
    for(let i=0;i<16;i++)oval(Math.random()*w,horizon-Math.random()*h*.026,unit*4,unit,'#1a114699');
  }
  function island(){
    const r=Math.min(w*.108,h*.09),y=h*.32,water=h*.4;
    glow(cx,y,r*2.2,'#ffe394');
    oval(cx,y,r,r,'#fff39a');smile(cx,y,r*.155);
    rect(0,water,w,horizon-water,gradient(water,horizon,'#fd92ac','#926cd6','#256fa4','#2ad4ce'));
    for(let i=0;i<180;i++){
      const a=Math.random()*w,b=water+Math.random()*(horizon-water);
      rect(a,b,unit*(1+Math.random()*7),unit*.6,Math.abs(a-cx)<r*.65?'#ffed99b3':'#fff0f742');
    }
    for(const side of [-1,1]){
      const length=Math.min(w*.29,h*.27);
      c.save();c.translate(cx+side*w*.46,horizon);c.scale(-side*length,length);
      oval(0,0,.52,.088,'#3c2362');
      c.beginPath();c.moveTo(-.065,0);c.quadraticCurveTo(-.04,-.56,.25,-.99);
      c.quadraticCurveTo(.06,-.53,.06,0);c.fillStyle='#34195c';c.fill();
      c.translate(.23,-.96);
      for(let i=0;i<7;i++){
        c.save();c.rotate((i-3)*.58-1.34);
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.34,-.3,.69,.12);
        c.quadraticCurveTo(.4,-.008,0,.065);c.fillStyle=i%2?'#244275':'#242253';c.fill();c.restore();
      }
      for(const a of [-.06,.025,.1])oval(a,.055,.05,.05,'#592459');
      c.restore();
    }
  }
  function grove(){
    const size=Math.min(w*.136,h*.13);
    for(let i=0;i<3;i++){
      const color=['#3aaa99','#1a7e85','#164f64'][i];
      for(let x=0;x<w+size;x+=size*.73){
        oval(x,horizon,size*1.3,size*(1.68-.46*i+.26*Math.sin(x/size+i)),color);
      }
    }
    function mushroom(x,y,r,red){
      oval(x,y+r*.1,r*.43,r*.73,'#ffe7b9');
      smile(x,y+r*.21,r*.092);
      oval(x,y-r*.21,r*.98,r*.23,'#823861');
      c.beginPath();c.ellipse(x,y-r*.25,r,r*.91,0,Math.PI,2*Math.PI);
      c.fillStyle=red?'#ff5c80':'#ad7bff';c.fill();
      for(const dx of [-.56,0,.56])oval(x+dx*r,y-(dx?.55:.89)*r,r*.144,r*.133,'#fff0e5');
    }
    for(const side of [-1,1]){
      mushroom(cx+w*.385*side,horizon-size*.86,size,true);
      mushroom(cx+w*.255*side,horizon-size*.4,size*.58,false);
    }
    for(let i=0;i<48;i++){
      const x=Math.random()*w,y=h*(.14+.49*Math.random());
      glow(x,y,unit*5,'#fff880aa');rect(x,y,unit,unit,'#fffee8');
    }
  }
  function city(){
    const moon=theme==='moon';
    const r=Math.min(w*.107,h*.085),mx=w*.71,my=h*.19;
    glow(mx,my,3.3*r,moon?'#75f9ff73':'#ff9a9f99');
    // Crescent and banded sun are made of horizontal pixel rows.
    const disk=gradient(my-r,my+r,'#fffadc',moon?'#89fffd':'#ff8266');
    const pixel=Math.max(1,Math.round(r/19));
    for(let y=-r;y<r;y+=pixel){
      const span=Math.round(Math.sqrt(r*r-y*y)/pixel)*pixel;
      const cut=(y+.29*r)/r;
      const shadow=moon&&Math.abs(cut)<.92?.43*r-r*Math.sqrt(.92**2-cut**2):span;
      if(!moon&&y>0&&Math.floor(y/pixel)%4===0)continue;
      rect(mx-span,my+y,Math.max(0,Math.min(span,shadow)+span),pixel+.5,disk);
    }
    for(let i=0;i<11;i++){
      const x=Math.random()*w,y=h*(.27+.22*Math.random());
      for(let j=0;j<3;j++)rect(x+unit*j*4,y-unit*2*j,unit*(23-7*j),unit*2,moon?'#a3eaff33':'#ffd7e343');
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
  }
  c.save();
  c.beginPath();c.rect(0,0,w,horizon);c.clip();
  const paint={moon:city,sunset:city,candy,orbit,island,grove};
  paint[theme]();
  c.restore();
  rect(0,horizon,w,h-horizon,gradient(horizon,h,...floor));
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
