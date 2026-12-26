const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const modelURL='./bit-flight.js';
const turn=Math.PI*2;
const duration=2700;
const ease=x=>x*x*(3-2*x);

// The same silhouette is available immediately, and on devices without WebGL.
const vector=`<svg viewBox="0 0 260 205" aria-hidden="true">
  <defs><radialGradient id="pearl" cx=".39" cy=".25" r=".76">
    <stop stop-color="white"/><stop offset=".64" stop-color="#e6f4ff"/><stop offset="1" stop-color="#aaa8e0"/>
  </radialGradient></defs>
  <g class="bit-head" fill="url(#pearl)">
    <ellipse cx="130" cy="102" rx="58" ry="66"/>
    <rect x="79" y="56" width="102" height="67" rx="26" fill="#152445" stroke="#8194bc" stroke-width="3"/>
    <path class="eyes" d="M109 80v16m42-16v16" stroke="#60fff2" stroke-width="10" stroke-linecap="round"/>
    <path d="M124 97q6 7 12 0" stroke="#60fff2" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M130 143l-7-7a4 4 0 0 1 7-5 4 4 0 0 1 7 5z" fill="#ff557e"/>
    <g id="hand"><ellipse cx="60" cy="123" rx="12" ry="20" transform="rotate(-24 60 123)"/><ellipse cx="69" cy="117" rx="6" ry="9"/></g>
    <use href="#hand" transform="translate(260) scale(-1 1)"/>
  </g></svg>`;

class StudyBit extends HTMLElement {
  static observedAttributes=['hidden','motion','state'];
  connectedCallback(){
    this.innerHTML=`<button type="button" class="bit-tap" aria-label="Send Bit flying">
      <span class="bit-model" aria-hidden="true">${vector}</span></button>`;
    this.button=this.querySelector('button');
    this.sprite=this.querySelector('span');
    for(let i=0;i<15;i++){
      const star=document.createElement('i');
      const a=i*turn/15;
      star.style.cssText=`left:${50+Math.cos(a)*(i%2?44:40)}%;top:${50+Math.sin(a)*(i%2?46:40)}%;animation-delay:-${i*.31}s`;
      this.sprite.append(star);
    }
    this.eyes=this.querySelector('.eyes');
    this.lookX=this.lookY=0;
    this.button.onclick=()=>this.fly();
    addEventListener('pointermove',event=>{
      if(!this.moving||event.pointerType==='touch')return;
      this.pointer={x:event.clientX,y:event.clientY};
      this.request();
    },{passive:true});
    const reset=()=>{this.pointer=null;this.request()};
    document.documentElement.addEventListener('pointerleave',reset);
    addEventListener('blur',reset);
    addEventListener('scroll',()=>this.fly(),{passive:true});
    addEventListener('resize',()=>{this.position();this.request()});
    addEventListener('keydown',e=>{if(e.key==='Escape')this.land()});
    document.addEventListener('visibilitychange',()=>this.refresh());
    reduced.addEventListener('change',()=>this.refresh());
    this.refresh();
  }
  get moving(){return !this.hidden&&!document.hidden&&!reduced.matches&&this.getAttribute('motion')==='full'}
  attributeChangedCallback(name,prev,next){
    if(this.button&&prev!==next)this.refresh();
  }
  refresh(){
    this.button.disabled=!this.moving;
    this.button.setAttribute('aria-label',this.moving?'Send Bit flying':'Bit, study companion');
    if(!this.moving){
      this.pointer=null;
      this.land();
      this.lookX=this.lookY=0;
      this.eyes.removeAttribute('transform');
    }
    if(this.hidden||document.hidden)return;
    this.position();
    if(!this.loading){
      this.loading=import(modelURL).then(({model})=>{
        const canvas=document.createElement('canvas');
        this.draw=model(canvas);
        if(!this.draw)return;
        this.sprite.prepend(canvas);
        this.sprite.classList.add('has-model');
        canvas.addEventListener('webglcontextlost',()=>{
          this.draw=null;
          this.sprite.classList.remove('has-model');
          canvas.remove();
        });
        this.request();
      }).catch(()=>{}); // The vector still flies if the renderer is unavailable.
    }
    this.request();
  }
  position(){
    const slot=document.querySelector('.bit-home')?.getBoundingClientRect();
    if(slot?.width&&slot.top>=0&&slot.bottom<innerHeight&&innerWidth>800){
      this.style.cssText=`left:${slot.left}px;top:${slot.top}px;width:${slot.width}px`;
    }else this.removeAttribute('style');
  }
  fly(){
    if(!this.moving){if(!this.hidden)this.position();return}
    if(document.querySelector('dialog[open],.nav-open'))return;
    if(this.launch){
      this.lastScroll=performance.now();
      return;
    }
    this.origin=this.getBoundingClientRect();
    this.lookX=this.lookY=0;
    this.eyes.removeAttribute('transform');
    this.launch=this.lastScroll=performance.now();
    this.setAttribute('data-air','');
    document.body.append(this.sprite);
    this.request();
  }
  land(){
    if(!this.launch)return;
    this.launch=0;
    this.position();
    this.sprite.removeAttribute('style');
    this.sprite.querySelector('svg').removeAttribute('style');
    this.removeAttribute('data-air');
    this.button.append(this.sprite);
    this.request();
  }
  request(){
    if(!this.frame)this.frame=requestAnimationFrame(now=>this.tick(now));
  }
  gaze(now){
    let x=0,y=0;
    if(this.pointer){
      const box=this.getBoundingClientRect();
      const dx=this.pointer.x-box.left-box.width*.5;
      const dy=this.pointer.y-box.top-box.height*.43;
      const distance=Math.hypot(dx,dy,box.width*.45);
      x=dx/distance;
      y=dy/distance;
    }
    const blend=1-Math.exp(-Math.min(50,now-(this.lastGaze||0))/65);
    this.lastGaze=now;
    this.lookX+=(x-this.lookX)*blend;
    this.lookY+=(y-this.lookY)*blend;
    if(!this.draw){
      this.eyes.setAttribute('transform',`translate(${8*this.lookX} ${6*this.lookY})`);
      if(Math.hypot(this.lookX-x,this.lookY-y)>.002)this.request();
    }
  }
  tick(now){
    this.frame=0;
    if(this.hidden||document.hidden)return;
    if(this.launch&&document.querySelector('dialog[open],.nav-open'))this.land();
    if(this.launch&&now-this.launch>=duration){
      const again=now-this.lastScroll<350;
      this.land();
      if(again)this.fly();
    }
    let spin=0,bank=0;
    if(this.launch){
      const f=Math.max(0,(now-this.launch)/duration);
      const w=innerWidth,h=innerHeight;
      if(f>.6)this.position();
      const start=this.origin,end=this.getBoundingClientRect();
      const t=ease(f),arc=Math.sin(Math.PI*t);
      const size=start.width+(end.width-start.width)*t;
      const width=size+(Math.min(192,w*.37)-size)*arc;
      const x=start.left+(end.left-start.left)*t+(size-width)/2;
      const y=start.top+(end.top-start.top)*t+(size-width)*.394;
      const dx=(start.left>w/2?.07:.84)*(w-width);
      const dy=(.42+.23*Math.sin(turn*t))*(h-width*.79);
      const left=x+(dx-x)*arc,top=y+(dy-y)*arc;
      bank=.27*Math.sin(turn*t);
      spin=turn*ease(Math.max(0,(f-.61)/.39));
      this.sprite.style.width=width+'px';
      this.sprite.style.transform=`translate3d(${left}px,${top}px,0)`;
      if(!this.draw)this.sprite.querySelector('svg').style.transform=`rotate(${bank}rad) rotateY(${spin}rad)`;
    }
    if(this.moving&&!this.launch)this.gaze(now);
    if(this.draw&&(this.launch||!this.moving||!this.lastDraw||now-this.lastDraw>=40)){
      this.draw(this.moving?now/1000:0,this.getAttribute('state'),bank,spin,!!this.launch,this.lookX,this.lookY);
      this.lastDraw=now;
    }
    if(this.launch||(this.draw&&this.moving))this.request();
  }
}
customElements.define('study-bit',StudyBit);
