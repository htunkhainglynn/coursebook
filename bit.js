import {encore,duration as encoreDuration} from './encore.js';
import {companion,shape} from './companion.js';
import {shakeDetector,supportsMotion} from './motion.js';
import {gear} from './gear.js';
const coarse=matchMedia('(pointer: coarse)');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const modelURL='./bit-flight.js';
const turn=Math.PI*2;
const idleTime=60000;
/** @type {Record<string,[number,string]>} */
const tricks={
  dance:[4200,'Boop, boop! Dance party!'],
  peek:[2700,'Peekaboo! Found you!'],
  juggle:[4500,'One, two, three! Still got ’em!'],
  heart:[2800,'A little heart for you!'],
  dab:[2600,'Whee! Nailed it!'],
  spin:[4900,'My victory spin is for every little thing you figured out along the way.'],
  laugh:[3400,'That tickles!'],
  flip:[1150,'Up we go!'],
  dizzy:[2400,'Everything’s spinning!'],
  tumble:[3500,'Whoa, whoa… I’m okay!']
};
const trickKeys={d:'dance',p:'peek',j:'juggle',h:'heart',b:'dab',s:'spin'};
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const ease=x=>x*x*(3-2*x);

// The same silhouette is available immediately, and on devices without WebGL.
export const vector=`<svg viewBox="0 0 260 205" aria-hidden="true">
  <defs><radialGradient id="pearl" cx=".39" cy=".25" r=".76">
    <stop stop-color="white"/><stop offset=".64" stop-color="#e6f4ff"/><stop offset="1" stop-color="#aaa8e0"/>
  </radialGradient></defs>
  <g class="bit-head" fill="url(#pearl)">
    <path display="none" class="outfit hoodie" fill="#7861ca" d="M65 97a65 78 0 1 1 130 0l-8 63q-57 26-114 0Z"/>
    <g display="none" class="rank-byte" fill="#26c890" stroke="#187c6f" stroke-width="3">
      <rect x="91" y="12" width="20" height="43" rx="5" transform="rotate(-25 101 33)"/>
      <rect x="149" y="12" width="20" height="43" rx="5" transform="rotate(25 159 33)"/>
    </g>
    <g display="none" class="rank-cat" fill="#5ff4fd" stroke="#463398" stroke-width="7" stroke-linejoin="round">
      <path d="M72 59L75 19L112 45Z M188 59L185 19L148 45Z"/>
      <rect x="60" y="68" width="16" height="36" rx="8"/><rect x="184" y="68" width="16" height="36" rx="8"/>
    </g>
    <g display="none" class="rank-rgb" stroke-linecap="round" fill="none" stroke-width="10">
      <path stroke="#ff579b" d="M75 87L35 37M185 87L225 37"/>
      <path stroke="#b379ff" d="M75 96L23 69M185 96L237 69"/>
      <path stroke="#54f8ff" d="M75 106L25 100M185 106L235 100"/>
    </g>
    <g display="none" class="rank-wings" fill="var(--rim,#ffad19)">
      <path d="M78 95 Q28 80 20 36 Q54 42 79 74 M182 95 Q232 80 240 36 Q206 42 181 74"/>
      <path fill="#a48cff" d="M78 98 Q38 106 26 77 Q57 76 78 90 M182 98 Q222 106 234 77 Q203 76 182 90"/>
    </g>
    <ellipse display="none" class="rank-halo" cx="130" cy="21" rx="35" ry="8" fill="none" stroke="#ffb029" stroke-width="6"/>
    <ellipse cx="130" cy="102" rx="58" ry="66" fill="var(--shell,url(#pearl))"/>
    <rect x="79" y="56" width="102" height="67" rx="26" fill="#152445" stroke="var(--rim,#8194bc)" stroke-width="3"/>
    <g class="tech-jacket"><path fill="#6256bf" d="M77 122Q130 141 183 122Q179 175 130 175Q81 175 77 122Z"/><path d="M108 132v18m44-18v18" stroke="white" stroke-width="2"/></g>
    <g class="tech-specs" fill="none" stroke="#7078bd" stroke-width="3"><circle cx="109" cy="86" r="18"/><circle cx="151" cy="86" r="18"/><path d="M127 85h6"/></g>
    <path class="eyes" d="M109 80v16m42-16v16" stroke="#60fff2" stroke-width="10" stroke-linecap="round"/>
    <path d="M124 97q6 7 12 0" stroke="#60fff2" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M130 143l-7-7a4 4 0 0 1 7-5 4 4 0 0 1 7 5z" fill="#ff557e"/>
    <g display="none" class="outfit glasses" fill="none" stroke="#ffce6b" stroke-width="3"><circle cx="109" cy="86" r="17"/><circle cx="151" cy="86" r="17"/><path d="M126 84h8"/></g>
    <path display="none" class="outfit hoodie" fill="#8164db" d="M80 135q50 35 100 0v18q-50 33-100 0Z"/>
    <path display="none" class="outfit cap" fill="#383460" d="M90 48V26h80v22Q130 62 90 48M63 28l67-22 67 22-67 15Z"/>
    <path display="none" class="outfit crown" fill="#ffc03b" d="M97 46L90 13l23 16 17-25 17 25 23-16-7 33Z"/>
    <g display="none" class="outfit phones" stroke="#6350b7" stroke-width="8" fill="none"><path d="M65 90a65 65 0 0 1 130 0"/><path stroke-width="22" stroke-linecap="round" d="M65 77v26m130-26v26"/></g>
    <path display="none" class="outfit book" fill="#89dbca" stroke="#284d62" stroke-width="3" d="M83 137l47 10 47-10v34l-47 10-47-10zM130 147v34"/>
    <g id="hand"><ellipse cx="60" cy="123" rx="12" ry="20" transform="rotate(-24 60 123)"/><ellipse cx="69" cy="117" rx="6" ry="9"/></g>
    <g class="other-hand"><use href="#hand" transform="translate(260) scale(-1 1)"/></g>
  </g></svg>`;

class StudyBit extends HTMLElement {
  static observedAttributes=['hidden','motion','state','data-studying'];
  connectedCallback(){
    this.innerHTML=`<button type="button" class="bit-tap" title="Bit" aria-description="Drag or use arrow keys to move. Scroll to the top to send Bit home." aria-keyshortcuts="D P J H B S" aria-label="Ask Bit for a study tip" aria-expanded="false" aria-controls="bit-help">
      <span class="bit-model" aria-hidden="true">${vector}</span></button>
      <div id="bit-help" hidden>
        <button class="bit-close" aria-label="Close Bit’s tip">×</button>
        <span class="bit-name"><button class="bit-surprise" type="button" aria-label="Play a surprise with Bit"></button>Bit</span>
        <p role="status"></p>
        <div class="bit-tools">
          <div class="bit-timer bit-session" hidden>
            <b></b><output class="bit-elapsed" aria-live="off"></output>
            <div><button data-bit-toggle></button><button data-bit-reset>Reset</button><button data-bit-finish title="Stop and save this session">Stop</button></div>
          </div>
          <button class="bit-action"></button><button class="bit-home-action" hidden>Send home</button>
        </div>
      </div>`;
    this.button=this.querySelector('button');
    this.sprite=this.querySelector('span');
    for(let i=0;i<15;i++){
      const star=document.createElement('i');
      const a=i*turn/15;
      star.style.cssText=`left:${50+Math.cos(a)*(i%2?44:40)}%;top:${50+Math.sin(a)*(i%2?46:40)}%;--delay:-${i*.31}s;--stagger:${(i%5)*60}ms;--dx:${Math.cos(a)*32}px;--dy:${Math.sin(a)*32}px`;
      this.sprite.append(star);
    }
    this.eyes=this.querySelector('.eyes');
    this.lookX=this.lookY=0;
    this.panel=this.querySelector('div');
    this.action=/** @type {HTMLButtonElement} */(this.panel.querySelector('.bit-action'));
    this.homeAction=/** @type {HTMLButtonElement} */(this.panel.querySelector('.bit-home-action'));
    this.returnHome=()=>{
      this.dismiss(true);
      if(scrollY>0)window.scrollTo({top:0,behavior:this.moving?'smooth':'instant'});
      else this.goHome();
    };
    this.homeAction.onclick=this.returnHome;
    addEventListener('bit-texture',()=>this.request());
    this.friend=companion(this);
    this.round=0;
    let trick=0;
    const cycle=['heart','peek','juggle','dance','dab','spin','flip','laugh'];
    this.querySelector('.bit-surprise').addEventListener('click',()=>this.trick(cycle[trick++%cycle.length]));
    this.nextTumble=0;
    this.laughIndex=0;
    this.motionSample=event=>{
      this.friend.tilt(event);
      if(this.detectShake(event))this.tumble(performance.now());
    };
    addEventListener('bit-motion-granted',()=>{
      removeEventListener('devicemotion',this.motionSample);
      this.detectShake=null;
      this.refresh();
    });
    this.flightCheer=Math.floor(Math.random()*6);
    this.playingVideo=false;
    this.voice=new Audio();
    this.music=new Audio();
    this.voice.volume=.78;
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.stopAudio()});
    this.reactionStart=-2000;
    this.reactionTime=1550;
    const button=this.button;
    button.onpointerdown=e=>{
      if(!e.isPrimary){
        if(e.pointerType==='touch'&&this.drag?.touch&&!this.held&&!this.dragged&&e.timeStamp-this.drag.start<240){
          clearTimeout(this.holdTimer);
          this.held=true;
          this.drag.pair=true;
          this.trick('spin');
        }
        return;
      }
      if(e.button!==0||this.drag)return;
      button.setAttribute('data-pointer','');
      // Moving Bit can expose a draggable link under the original press.
      if(e.pointerType==='mouse'){
        e.preventDefault();
        button.focus({preventScroll:true});
      }
      this.settle();
      const box=this.getBoundingClientRect();
      this.touchInput=e.pointerType==='touch';
      this.drag={box,points:[{x:e.clientX,y:e.clientY}],touch:this.touchInput,start:e.timeStamp,id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,turns:0,direction:0,changed:0,
        fx:(e.clientX-box.left)/box.width,fy:(e.clientY-box.top)/box.height};
      this.dragged=false;
      this.held=false;
      this.holdTimer=setTimeout(()=>{
        if(!this.drag||this.dragged||this.hidden||document.hidden)return;
        this.held=true;
        if(this.drag.fy<.395)this.friend.magic('rub');
        else if(e.width>30&&e.height>30)this.friend.magic('cover');
        else this.trick('dance');
      },620);
      button.setPointerCapture(e.pointerId);
    };
    button.onpointermove=e=>{
      const d=this.drag;
      if(!d||d.pair||d.id!==e.pointerId)return;
      if(d.touch){this.moveTouch(d,e);return}
      if(this.atDesk&&!this.drop&&!this.dragged&&d.points.length<160){
        d.points.push({x:e.clientX,y:e.clientY});
        const r=this.button.getBoundingClientRect();
        if(d.fy<.395&&Math.abs(e.clientY-d.y)<23&&Math.abs(e.clientX-d.x)<60)return;
        if((d.fx<.31||d.fx>.69||d.fy<.41||d.fy>.72)&&e.timeStamp-d.start<1800&&
          e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){
          clearTimeout(this.holdTimer);d.drawing=true;return;
        }
      }
      if(!this.dragged){
        if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return;
        clearTimeout(this.holdTimer);
        this.cancelTap();
        this.beginDrag();
      }
      const dx=e.clientX-d.lastX;
      if(Math.abs(dx)>23){
        const now=performance.now();
        if(now-d.changed>380)d.turns=0;
        if(d.direction&&d.direction!==Math.sign(dx))d.turns++;
        if(d.turns>=3){
          if(this.dataset.reaction!=='dizzy')this.react('dizzy',tricks.dizzy[0]);
          d.turns=0;
        }
        d.direction=Math.sign(dx);d.changed=now;d.lastX=e.clientX;
      }
      this.pin(e.clientX,e.clientY,d.fx,d.fy);
    };
    button.onpointerup=e=>{
      const d=this.drag;
      if(d&&d.id===e.pointerId){
        this.tapSpot=d;
        if(d.touch){
          clearTimeout(this.holdTimer);
          if(d.preview)this.endTouch(d,e);
          else if(!this.held&&e.timeStamp-d.start>340){
            this.held=true;this.friend.magic('cover');
          }
          return;
        }
        if(d.drawing&&!this.dragged&&!this.held){
          const glyph=shape(d.points);
          if(glyph){this.held=true;this.friend.magic(glyph);return}
          if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>14){
            this.beginDrag();this.pin(e.clientX,e.clientY,d.fx,d.fy);return;
          }
        }
      }
    };
    button.oncontextmenu=e=>{if(this.drag)e.preventDefault()};
    button.onlostpointercapture=e=>{
      if(this.drag?.id!==e.pointerId)return;
      clearTimeout(this.holdTimer);
      const d=this.drag;
      this.drag=null;
      if(d.preview)this.endTouch(d,null);
      if(!d.touch&&this.dragged)this.land();
      this.removeAttribute('data-dragging');
    };
    button.onclick=e=>{
      if(e.detail&&(this.dragged||this.held))return;
      if(e.detail&&this.tapSpot&&this.friend.specialTap(this.tapSpot)){this.cancelTap();return}
      if(!e.detail||!this.touchInput){this.respond();return}
      // Wait briefly so a double tap doesn't start two spoken tips.
      if(this.pendingTap){this.trick('dab');return}
      this.pendingTap=setTimeout(()=>{
        this.pendingTap=0;
        if(!this.drag&&!this.hidden&&!document.hidden)this.respond();
      },300);
    };
    button.ondblclick=()=>{
      if(!this.touchInput&&!this.dragged&&!this.held&&this.moving){this.trick('flip')}
    };
    button.onkeydown=e=>{
      if(e.altKey||e.metaKey||e.ctrlKey)return;
      if(this.friend.secretKey(e))return;
      const secret=trickKeys[e.key.toLowerCase()];
      if(secret){
        if(!e.repeat)this.trick(secret);
        e.preventDefault();return;
      }
      const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
      const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
      if(!dx&&!dy)return;
      e.preventDefault();
      this.settle();
      const box=this.getBoundingClientRect();
      this.pin(box.left+box.width/2+dx*24,box.top+box.height/2+dy*24);
      this.savePin();
    };
    this.querySelector('.bit-close').addEventListener('click',()=>this.dismiss(true));
    document.addEventListener('pointerdown',e=>{if(e.target instanceof Node&&!button.contains(e.target))this.friend.reset();if(e.target instanceof Node&&!this.contains(e.target))this.dismiss()});
    this.addEventListener('focusout',e=>{if(!(e.relatedTarget instanceof Node)||!this.contains(e.relatedTarget))this.dismiss()});
    for(const type of ['pointerdown','keydown','scroll','pointermove']){
      addEventListener(type,()=>this.activity(),{passive:true});
    }
    addEventListener('pointermove',event=>{
      if(!this.moving||event.pointerType==='touch')return;
      this.trackSweeps(event);
      this.pointer={x:event.clientX,y:event.clientY};
      this.request();
    },{passive:true});
    const reset=()=>{this.sweep=null;this.pointer=null;this.request()};
    document.documentElement.addEventListener('pointerleave',reset);
    addEventListener('blur',reset);
    addEventListener('scroll',()=>this.follow(),{passive:true});
    addEventListener('pageshow',()=>this.position());
    let viewportWidth=innerWidth;
    addEventListener('resize',()=>{
      // The mobile address bar changes the height repeatedly during a scroll.
      // Fixed elements already track it. Do not cancel an in-progress flight.
      if(coarse.matches&&innerWidth===viewportWidth){
        if(this.route&&this.hasAttribute('data-side')){
          this.shiftRoute(this.route.height-innerHeight);
          this.route.height=innerHeight;
        }
        if(!this.launch&&!this.intro&&!this.lap&&!this.drag){
          this.follow();
          this.positionPanel();
        }
        return;
      }
      viewportWidth=innerWidth;
      this.finishIntro();this.landLap();this.settle();this.position();this.positionPanel();this.request();
    });
    addEventListener('keydown',e=>{
      if(e.key==='Tab'||e.key.startsWith('Arrow'))button.removeAttribute('data-pointer');
      if(e.key==='Escape'){
        clearTimeout(this.holdTimer);
        this.friend.reset();
        if(this.dataset.effect){
          this.button.querySelector('.bit-prop')?.remove();
          delete this.dataset.effect;delete this.dataset.reaction;
        }
        if(tricks[this.dataset.reaction])delete this.dataset.reaction;
        this.dismiss(true);this.settle();
      }
    });
    document.addEventListener('visibilitychange',()=>this.refresh());
    reduced.addEventListener('change',()=>this.refresh());
    this.refresh();
  }
  get moving(){return !this.hidden&&!document.hidden&&!reduced.matches&&this.getAttribute('motion')==='full'}
  attributeChangedCallback(name,prev,next){
    if(this.button&&prev!==next)this.refresh();
  }
  activity(){
    if(this.hidden||document.hidden)return;
    if(this.hasAttribute('data-asleep')){
      this.removeAttribute('data-asleep');
      this.react('wake',950);
      this.request();
    }
    this.lastActivity=performance.now();
    if(this.nap)return;
    const sleep=()=>{
      const remaining=idleTime-(performance.now()-this.lastActivity);
      if(remaining>0){this.nap=setTimeout(sleep,remaining);return}
      this.nap=0;
      if(this.drag||this.win?.open||this.hasAttribute('data-studying')){this.activity();return}
      this.pointer=null;
      this.setAttribute('data-asleep','');
      this.request();
    };
    this.nap=setTimeout(sleep,idleTime);
  }
  refresh(){
    if(this.hidden||document.hidden){
      this.finishIntro(false);
      clearTimeout(this.blinkTimer);
      clearTimeout(this.holdTimer);
      this.landLap();
      clearTimeout(this.nap);
      this.nap=0;
      this.dismiss();
    }else if(!this.nap&&!this.hasAttribute('data-asleep'))this.activity();
    if(!this.moving)this.stopMotion();
    else if(!this.detectShake&&supportsMotion()){
      this.detectShake=shakeDetector();
      addEventListener('devicemotion',this.motionSample);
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
  stopMotion(){
    if(this.detectShake){
      removeEventListener('devicemotion',this.motionSample);
      this.detectShake=null;
    }
    this.finishIntro();
    this.landLap();
    this.sweep=null;
    this.pointer=null;
    this.settle();
    this.lookX=this.lookY=0;
    this.eyes.removeAttribute('transform');
    delete this.dataset.reaction;
  }
  // Count wide, rapid changes of direction, never a single fast trip across the page.
  trackSweeps(event){
    const now=event.timeStamp,x=event.clientX,y=event.clientY;
    if(event.buttons||!this.canTumble(now)){
      this.sweep=null;
      return;
    }
    const s=this.sweep;
    if(!s||now-s.last>180||now-s.start>950){
      this.sweep={start:now,last:now,x,y,dx:0,dy:0,turns:0,distance:0};
      return;
    }
    s.last=now;
    const dx=x-s.x,dy=y-s.y,length=Math.hypot(dx,dy);
    if(length<85)return;
    if(dx*s.dx+dy*s.dy<0)s.turns++;
    s.distance+=length;
    Object.assign(s,{x,y,dx,dy});
    if(s.turns<3||s.distance<Math.max(850,(now-s.start)*1.6))return;
    this.sweep=null;
    this.tumble(now);
  }
  canTumble(now){
    return this.moving&&!this.drag&&!this.launch&&!this.dataset.reaction&&!this.playingVideo&&
      !this.hasAttribute('data-studying')&&this.panel.hidden&&now>=this.nextTumble;
  }
  tumble(now){
    if(!this.canTumble(now)||!this.voice.paused||document.querySelector('dialog[open],.nav-open'))return;
    this.activity();
    this.cancelTap();
    this.nextTumble=now+12000;
    this.button.setAttribute('data-pointer','');
    const box=this.getBoundingClientRect();
    this.style.setProperty('--floor',Math.max(0,innerHeight-box.bottom+box.height*.08-6)+'px');
    this.react('tumble',tricks.tumble[0]);
  }
  trick(name){
    if(this.hidden||this.win?.open)return;
    const [duration,message]=tricks[name];
    this.activity();
    this.dismiss(true);
    this.button.focus({preventScroll:true});
    if(!this.moving){this.say(message,{timeout:3600,cue:name});return}
    this.react(name,duration);
  }
  react(name,ms=1550,silent=false){
    if(!this.moving)return;
    this.button.querySelector('.bit-prop')?.remove();
    delete this.dataset.effect;
    if(!silent&&name==='laugh')this.speak(['laugh','laugh-2','laugh-3'][this.laughIndex++%3]);
    else if(!silent&&tricks[name])this.speak(name);
    this.dataset.reaction=name;
    this.reactionStart=performance.now();
    this.reactionTime=ms;
    this.request();
  }
  dress(ids){
    const key=ids.join(' ');
    if(this.dataset.wear===key)return;
    this.dataset.wear=key;
    for(const [slot,selector,classic] of [['body','.tech-jacket','hoodie'],['eyes','.tech-specs','glasses']]){
      const covered=ids.includes(classic)||gear.some(i=>ids.includes(i.id)&&i.slot===slot);
      this.sprite.querySelector(selector).setAttribute('display',covered?'none':'inline');
    }
    const head=this.sprite.querySelector('.bit-head');
    head.querySelectorAll('.garment').forEach(g=>g.remove());
    for(const item of gear.filter(i=>ids.includes(i.id))){
      const [x,y,,w]=item.anchor;
      const image=document.createElementNS('http://www.w3.org/2000/svg','image');
      image.setAttribute('class','garment');
      image.setAttribute('href',item.src);
      image.setAttribute('width',String(41*w));
      image.setAttribute('height',String(20.5*w));
      image.setAttribute('x',String(130+41*x-w*20.5));
      image.setAttribute('y',String(102-41*y-w*10.25));
      if(item.slot==='pack')head.prepend(image);else head.append(image);
    }
    this.request();
  }
  setMuted(muted){
    this.muted=muted;
    if(muted)this.stopAudio();
  }
  stopAudio(){
    this.music.pause();
    this.stopSpeech();
  }
  stopSpeech(){
    this.voice.onended=null;
    this.voice.pause();
  }
  speak(cue,done=null){
    this.stopSpeech();
    if(!cue||this.muted||this.hidden||document.hidden||this.playingVideo||!navigator.onLine)return false;
    this.voice.src=new URL('./bit-voice/'+cue+'.mp3',import.meta.url).href;
    this.voice.onended=done;
    // A blocked or unavailable recording leaves the text and controls intact.
    this.voice.play().catch(()=>{});
    return true;
  }
  victoryLap(stage){
    if(this.lap||this.win.dataset.choice)return;
    if(!this.moving){
      stage.toggleAttribute('data-burst');
      return;
    }
    this.settle();
    const rect=stage.getBoundingClientRect();
    const sky=document.createElement('div');
    sky.className='bit-sky';
    sky.setAttribute('aria-hidden','true');
    this.win.append(sky);
    stage.setAttribute('data-flying','');
    sky.append(this.sprite);
    this.sprite.style.width=rect.width+'px';
    this.lap={stage,sky,rect,start:performance.now(),duration:2900+Math.random()*700,
      side:Math.random()<.5?1:-1,reach:.8+Math.random()*.2,bend:Math.random()*1.8-1,
      high:Math.random()*.15,low:.71+Math.random()*.19,lastSpark:0};
    // A quick tap can start the lap while the achievement line is still playing.
    // Give the line time to finish and use the same player so voices never overlap.
    const lap=this.lap;
    const cheer=()=>{
      if(this.lap!==lap)return;
      this.flightCheer=this.flightCheer%6+1;
      this.speak('flight-'+this.flightCheer);
    };
    if(this.voice.paused||this.voice.ended)cheer();
    else{
      const remaining=this.voice.duration-this.voice.currentTime;
      lap.duration+=Number.isFinite(remaining)?remaining*1000:3000;
      this.voice.onended=cheer;
    }
    delete this.dataset.reaction;
    this.request();
  }
  landLap(cheer=false){
    if(!this.lap)return;
    const {stage,sky}=this.lap;
    this.lap=null;
    this.sprite.style.width=this.sprite.style.transform='';
    stage.removeAttribute('data-flying');
    stage.append(this.sprite);
    sky.remove();
    if(cheer)this.react('lecture',1900);
    this.request();
  }
  traceLap(now){
    const lap=this.lap;
    const {rect,sky,side,reach,bend,high,low}=lap;
    const t=clamp((now-lap.start)/lap.duration,0,1);
    if(t===1){this.landLap(true);return}
    // Ease away from the stage, then sweep a new looping path inside the viewport.
    const arc=Math.sin(t*Math.PI);
    const phase=turn*t*(lap.duration>5200?2:1)+bend*arc;
    const scale=1-(1-Math.min(.58,130/rect.width))*Math.min(1,arc*2);
    const rx=rect.width*scale/2,ry=rect.height*scale/2;
    const x=clamp(rect.x+rect.width/2+side*Math.sin(phase)*reach*(innerWidth/2-rx-8),rx,innerWidth-rx);
    const base=rect.y+rect.height/2;
    const y=clamp(base+(low*innerHeight-base)*arc*arc+innerHeight*(.14+high)*Math.sin(2*phase)*arc,ry,innerHeight-ry);
    const tilt=side*.32*Math.cos(phase)*arc;
    this.sprite.style.transform=`translate3d(${x-rect.width/2}px,${y-rect.height/2}px,0) scale(${scale}) rotate(${tilt}rad)`;
    if(now-lap.lastSpark<36)return;
    lap.lastSpark=now;
    const star=document.createElement('b');
    star.style.left=x+(Math.random()-.5)*rx+'px';
    star.style.top=y+(Math.random()-.5)*ry+'px';
    star.style.width=9+Math.random()*17+'px';
    star.onanimationend=()=>star.remove();
    star.style.background=['#ffad13','#00bbb7','#9262ff','#ff5a99'][Math.floor(Math.random()*4)];
    sky.append(star);
  }
  finishIntro(land=true){
    if(!this.intro)return;
    this.music.pause();
    this.intro.stop();
    this.intro=null;
    const skip=this.win.querySelector('.bit-skip');
    const focus=skip===document.activeElement;
    skip.remove();
    delete this.win.dataset.intro;
    if(land&&this.win.open){
      if(focus)this.buttonStage.focus({preventScroll:true});
      this.react(this.win.dataset.celebration,1350);
    }
  }
  celebrate({item,course,quote,cue,routine,performed=false,milestone,reward,equip,recall,done,total,lectures,labs,next,advance,rest}){
    if(this.hidden||document.hidden||this.win?.open)return;
    const origin=this.getBoundingClientRect();
    this.activity();
    this.settle();
    this.touchLanding?.cancel();
    this.dismiss();
    this.position();
    const win=this.win=document.createElement('dialog');
    win.className='bit-win';
    win.setAttribute('aria-labelledby','bit-achievement bit-title');
    win.setAttribute('aria-describedby','bit-quote');
    win.innerHTML=`<button class="bit-close" aria-label="Close celebration">×</button>
      <button class="bit-stage" aria-label="Celebrate with Bit" title="Bit"></button>
      <div id="bit-achievement"></div>
      <h2 id="bit-title"></h2>
      <p id="bit-quote" role="status"></p>
      <p class="bit-reward" hidden></p>
      <div class="bit-progress">
        <div><strong></strong><span></span></div>
        <progress></progress>
        <p></p>
      </div>
      <div class="bit-choices">
        <button class="quick-recall" hidden>Quick recall · 3 questions</button>
        <p class="bit-upcoming"></p>
        <div><button class="bit-next"></button><button class="bit-rest">Take a break</button></div>
      </div>`;
    const lecture=item.kind==='lecture';
    const label=(n,word)=>n+' '+word+(n===1?'':'s');
    const message=win.querySelector('#bit-quote');
    const close=win.querySelector('button');
    const forward=/** @type {HTMLButtonElement} */(win.querySelector('.bit-next'));
    const pause=/** @type {HTMLButtonElement} */(win.querySelector('.bit-rest'));
    const upcoming=win.querySelector('.bit-upcoming');
    win.querySelector('#bit-achievement').textContent=lecture?'Lecture '+item.task.split('lecture-')[1]+' complete':'Lab complete';
    if(milestone){
      win.dataset.grew='';
      win.querySelector('#bit-achievement').textContent=milestone+' complete · Bit grew!';
    }
    win.querySelector('h2').textContent=item.title;
    message.textContent='“'+quote+'”';
    const badge=win.querySelector('p.bit-reward');
    if(reward){
      const button=document.createElement('button');
      button.textContent='Unlocked · '+reward+' →';
      button.onclick=equip;
      badge.append(button);badge.removeAttribute('hidden');
    }
    const quiz=/** @type {HTMLButtonElement} */(win.querySelector('.quick-recall'));
    quiz.hidden=!lecture;
    quiz.onclick=()=>{this.landLap();this.stopSpeech();recall()};
    win.querySelector('strong').textContent=course;
    win.querySelector('.bit-progress span').textContent=done+' of '+label(total,lecture?'lecture':'lab');
    const bar=win.querySelector('progress');
    bar.max=total;
    bar.value=done;
    bar.setAttribute('aria-label',course+(lecture?' lectures':' labs'));
    win.querySelector('.bit-progress p').textContent='Today · '+[lectures&&label(lectures,'lecture'),labs&&label(labs,'lab')].filter(Boolean).join(' and ');
    upcoming.textContent=next?'Up next · '+next.title:'All lectures and labs complete!';
    forward.textContent=next?(next.kind==='lecture'?'Next lecture':'Next lab'):'My Study';
    let departure;
    close.onclick=()=>win.close();
    win.onclick=e=>{
      if(e.target!==win)return;
      if(this.intro){this.finishIntro();return}
      const box=win.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)win.close();
    };
    forward.onclick=()=>{
      this.landLap();
      quiz.hidden=true;
      stage.disabled=true;
      win.dataset.choice='next';
      message.textContent=next?'“Let’s go! I’ll meet you there.”':'“We did it! Let’s see how far you’ve come.”';
      this.react('wave');
      forward.disabled=pause.disabled=true;
      const leave=()=>{
        if(!win.open)return;
        win.close();
        advance();
      };
      const speaking=this.speak(next?'next':'done',leave);
      departure=setTimeout(leave,speaking?4500:1350);
    };
    pause.onclick=()=>{
      this.landLap();
      quiz.hidden=true;
      stage.disabled=true;
      win.dataset.choice='rest';
      const paused=rest();
      message.textContent='“Time to rest. I’ll save your spot.”';
      this.speak('rest');
      this.react('nap');
      upcoming.textContent=paused?'Timer paused · Progress saved':'Your progress is saved.';
      forward.hidden=true;
      pause.textContent='Back to the page';
      pause.onclick=()=>win.close();
    };
    win.onclose=()=>{
      clearTimeout(departure);
      this.finishIntro(false);
      this.landLap();
      this.stopSpeech();
      this.button.append(this.sprite);
      win.remove();
      this.win=this.buttonStage=null;
      delete this.dataset.reaction;
      this.position();
      this.request();
    };
    this.append(win);
    const stage=this.buttonStage=/** @type {HTMLButtonElement} */(win.querySelector('.bit-stage'));
    stage.append(this.sprite);
    stage.onclick=()=>this.victoryLap(stage);
    const show=this.moving&&!performed;
    if(show){
      win.dataset.celebration=lecture?'lecture':'lab';
      win.dataset.intro='';
      const skip=document.createElement('button');
      skip.className='bit-skip';
      skip.textContent='Skip animation';
      skip.onclick=()=>this.finishIntro();
      win.append(skip);
    }
    win.showModal();
    const sound=this.speak(cue);
    this.react(lecture?'lecture':'lab',show?encoreDuration:2400);
    if(show){
      const showPlan=routine(sound);
      this.intro=encore(win,this.sprite,stage,origin,()=>this.finishIntro(),showPlan);
      if(sound){
        // The track is mixed below speech in the file, even on mobile browsers
        // where the device controls the volume of every audio element.
        this.music.src=new URL('./bit-music/'+showPlan.music+'.mp3',import.meta.url).href;
        this.music.play().catch(()=>{});
      }
    }
  }
  respond(){
    const choices=[];
    const add=(target,message,label,cue)=>{
      if(target)choices.push({target,message,label,cue});
    };
    const reading=document.querySelector('.lesson .pages');
    if(reading)add(reading,`I found your reading! ${reading.textContent}`,'Show reading','reading');
    add(document.querySelector('.study-top a.action'), 'Ready for your next study session?','Continue studying','study');
    add(document.querySelector('#new-plan'), 'Want to pick a time for your next lecture?','Plan a lecture','plan');
    add(document.querySelector('.schedule li:has(input:not(:checked)) a'), 'Here’s a lecture you haven’t checked off yet.','Open lecture','open');
    add(document.querySelector('.steps a:last-child'), 'Ready to move on? I’ll show you what’s next.','Go to next page','forward');
    add(document.querySelector('.resume:not([hidden])'),'I saved your place. Want to pick up where you left off?','Resume lecture','resume-lecture');
    add(document.querySelector('[data-search]'),'Hi, I’m Bit! I can find a lecture, lab or paper for you.','Search courses','search');
    if(!document.querySelector('#dashboard'))add(document.querySelector('#sidebar a[href$="/dashboard/"]'),'Every little bit counts. Want to see your progress?','My study','progress');
    add(document.querySelector('.brand'),'Feeling curious? Let’s explore the six courses.','Browse courses','browse');
    const {target,message,label,cue}=choices[this.round%choices.length];
    this.react(['wave','wink','bounce','hug'][this.round++%4]);
    this.say(message,{label,cue,run:()=>{
      if(target===reading)target.scrollIntoView({block:'center',behavior:this.moving?'smooth':'instant'});
      else target.click();
    }});
  }
  say(message,{label='',cue='',context='',run=null,timeout=0,course='',title=''}={}){
    clearTimeout(this.dismissTimer);
    this.homeAction.hidden=!!timeout||!this.hasAttribute('data-side')||!document.querySelector('#dashboard');
    this.panel.hidden=false;
    this.button.setAttribute('aria-expanded','true');
    const text=this.panel.querySelector('p');
    text.textContent=message+(context?' '+context:'');
    if(title){
      const caption=document.createElement('small'),name=document.createElement('strong');
      caption.textContent=course;
      name.textContent=title;
      text.append(caption,name);
    }
    this.action.hidden=!run;
    this.action.textContent=label;
    this.action.onclick=run?()=>{this.dismiss(true);run()}:null;
    if(timeout){
      const close=()=>{
        if(this.panel.matches(':focus-within,:hover'))this.dismissTimer=setTimeout(close,1000);
        else this.dismiss();
      };
      this.dismissTimer=setTimeout(close,timeout);
    }
    if(cue)this.speak(cue);
    this.messageScroll=scrollY;
    this.positionPanel();
    this.request();
  }
  positionPanel(){
    if(this.panel.hidden)return;
    const box=this.getBoundingClientRect();
    const {offsetWidth:w,offsetHeight:h}=this.panel;
    const left=box.left-w-8,right=box.right+8;
    let x=box.left+(box.width-w)/2,y=box.top+(box.height-h)/2;
    let edge;
    if(left>=12){x=left;edge='right'}
    else if(right+w<=innerWidth-12){x=right;edge='left'}
    else if(box.top>innerHeight-box.bottom){y=box.top-h-8;edge='bottom'}
    else{y=box.bottom+8;edge='top'}
    x=clamp(x,12,innerWidth-w-12);
    y=clamp(y,12,innerHeight-h-12);
    this.panel.style.left=x-box.left+'px';
    this.panel.style.top=y-box.top+'px';
    this.panel.dataset.edge=edge;
    this.panel.style.setProperty('--tail-x',clamp(box.left+box.width/2-x,24,w-24)+'px');
    this.panel.style.setProperty('--tail-y',clamp(box.top+box.height/2-y,24,h-24)+'px');
    this.panel.style.overflow=this.panel.scrollHeight>this.panel.clientHeight?'auto':'visible';
  }
  beginDrag(){
    if(this.held)delete this.dataset.reaction;
    this.dragged=true;
    this.setAttribute('data-dragging','');
  }
  // Follow the finger immediately. Only a completed drag changes the saved dock.
  moveTouch(d,e){
    const dx=e.clientX-d.x,dy=e.clientY-d.y;
    const distance=Math.hypot(dx,dy);
    if(!d.preview){
      if(distance<6)return;
      clearTimeout(this.holdTimer);
      this.dismiss();
      this.dragged=true;
      this.touchLanding?.cancel();
      d.base=this.getBoundingClientRect();
      d.viewport={width:innerWidth,height:innerHeight};
      d.preview=true;
      d.maxX=d.maxY=0;
      this.setAttribute('data-touch-drag','');
    }
    // Cache geometry at pickup. Only the compositor transform changes on each move.
    const {box,base,viewport}=d;
    d.maxX=Math.max(d.maxX,Math.abs(dx));
    d.maxY=Math.max(d.maxY,Math.abs(dy));
    const shrink=ease(clamp((distance-20)/145,0,1));
    const w=box.width+(Math.min(box.width,86)-box.width)*shrink;
    const h=w*box.height/box.width;
    const x=clamp(e.clientX-d.fx*w,0,viewport.width-w);
    const y=clamp(e.clientY-d.fy*h,0,viewport.height-h);
    const tx=x+w/2-base.left-base.width/2,ty=y+h/2-base.top-base.height/2;
    this.style.transform=`translate3d(${tx}px,${ty}px,0) scale(${w/base.width})`;
    if(this.atDesk&&!this.drop&&d.points.length<200)d.points.push({x:e.clientX,y:e.clientY});
    const step=e.clientX-d.lastX;
    if(Math.abs(step)>=12){
      const direction=Math.sign(step);
      if(e.timeStamp-d.changed>380)d.turns=0;
      if(d.direction&&direction!==d.direction)d.turns++;
      d.direction=direction;
      d.changed=e.timeStamp;
      d.lastX=e.clientX;
    }
  }
  endTouch(d,e){
    d.preview=false;
    const from=this.getBoundingClientRect();
    this.style.transform='';
    this.removeAttribute('data-touch-drag');
    this.request();
    if(!e){this.easeTouch(from);return}
    const elapsed=e.timeStamp-d.start,rise=d.y-e.clientY;
    const glyph=elapsed<1800&&shape(d.points);
    const tickle=d.turns>=2&&d.maxX<72&&d.maxY<32&&elapsed<850;
    const flick=d.maxX<28&&d.maxY<=145&&rise>=32&&rise>2*d.maxX&&elapsed<=280&&rise>=elapsed*.24;
    if(!this.held&&(glyph||tickle||flick)){
      this.easeTouch(from);
      if(glyph)this.friend.magic(glyph);
      else this.trick(tickle?'laugh':'flip');
      return;
    }
    const x=e.clientX,y=e.clientY;
    const home=document.querySelector('.bit-home')?.getBoundingClientRect();
    const back=document.querySelector('.bit-return')?.getBoundingClientRect();
    const originalTop=this.studyTop();
    const inside=r=>r?.height&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
    if(scrollY<=0&&(inside(home)||inside(back))){
      this.clearPin();
      this.position();
    }else{
      this.pin(x,y,d.fx,d.fy);
      if(x>innerWidth*.2&&x<innerWidth*.8)this.place([x<innerWidth/2?0:1,this.drop[1]]);
      this.savePin();
      if(d.turns>=3&&d.maxX>=72)this.react('dizzy',tricks.dizzy[0]);
      else if((y<110||y>innerHeight-100)&&this.moving)this.friend.magic('corner');
    }
    this.easeTouch(from);
    this.animateStudy(originalTop);
  }
  // Only the first pickup and the return change the height of the mobile dashboard.
  studyTop(){
    if(!this.moving||innerWidth>700||scrollY>0)return;
    return document.querySelector('.study-top > :first-child')?.getBoundingClientRect().top;
  }
  animateStudy(previous){
    if(previous==null)return;
    const offset=previous-this.studyTop();
    if(!offset)return;
    const elements=document.querySelectorAll('.study-top > :first-child,#dashboard > :not(.study-top)');
    for(const el of elements){
      if(el.getBoundingClientRect().top>innerHeight+Math.abs(offset))break;
      el.animate([{translate:'0 '+offset+'px'},{translate:'0 0'}],
        {duration:230,easing:'cubic-bezier(.22,.8,.25,1)'});
    }
  }
  easeTouch(from){
    if(!this.moving)return;
    const to=this.getBoundingClientRect();
    if(!to.width)return;
    const x=from.left-to.left+(from.width-to.width)/2;
    const y=from.top-to.top+(from.height-to.height)/2;
    const distance=Math.hypot(x,y,from.width-to.width);
    if(distance<1)return;
    this.touchLanding?.cancel();
    this.touchLanding=this.animate([
      {transform:`translate3d(${x}px,${y}px,0) scale(${from.width/to.width})`},
      {transform:'translate3d(0,0,0) scale(1)'}
    ],{duration:Math.min(280,130+distance*.65),easing:'cubic-bezier(.22,.8,.25,1)'});
  }
  cancelTap(){
    clearTimeout(this.pendingTap);
    this.pendingTap=0;
  }
  dismiss(explicit=false){
    this.cancelTap();
    clearTimeout(this.dismissTimer);
    // Scrolling, dragging and touch gestures hide the bubble without silencing Bit.
    if(explicit)this.stopSpeech();
    if(this.panel.hidden)return;
    this.panel.hidden=true;
    this.button.setAttribute('aria-expanded','false');
    if(explicit)this.button.focus({preventScroll:true});
  }
  land(){
    const from=this.getBoundingClientRect();
    const x=from.left+from.width/2,y=from.top+from.height/2;
    const slot=document.querySelector('.bit-home')?.getBoundingClientRect();
    if(slot?.width&&scrollY<=0&&x>=slot.left&&x<=slot.right&&y>=slot.top&&y<=slot.bottom){
      this.goHome();
      return;
    }
    const center=x>innerWidth*.2&&x<innerWidth*.8;
    if(center)this.place([x<innerWidth/2?0:1,this.drop[1]]);
    this.savePin();
    if(center)this.fly(from,'glide');
    else if((y<110||y>innerHeight-100)&&this.moving)this.friend.magic('corner');
    else if(this.dataset.reaction!=='dizzy')this.react('land');
  }
  goHome(){
    const from=this.getBoundingClientRect();
    const originalTop=coarse.matches?this.studyTop():null;
    this.clearPin();
    this.position();
    this.animateStudy(originalTop);
    this.fly(from,'home');
  }
  clearPin(){
    this.drop=null;
    this.removeAttribute('data-pinned');
    this.savePin();
  }
  savePin(){
    this.dispatchEvent(new CustomEvent('bit-placement',{detail:this.drop?.join(',')??null}));
  }
  restorePin(value){
    // Opening another lecture at the top must keep the saved position.
    const point=value?.split(',').map(Number);
    this.settle();
    this.dismiss();
    if(point?.length===2&&point.every(n=>Number.isFinite(n)&&n>=0&&n<=1)){
      this.float();
      this.place(point);
    }else{
      this.drop=null;
      this.removeAttribute('data-pinned');
      this.position();
    }
  }
  float(){
    this.setAttribute('data-side','');
    this.setAttribute('data-pinned','');
    this.style.left=this.style.top=this.style.width='';
    this.request();
  }
  place(point){
    this.aimedAt=null;
    this.drop=point;
    this.style.setProperty('--drop-x',point[0]);
    this.style.setProperty('--drop-y',point[1]);
    this.pinScroll=scrollY;
  }
  pin(x,y,fx=.5,fy=.5){
    this.dismiss();
    if(!this.drop)this.float();
    // Save fractions of the available space so resizing keeps the same edge in reach.
    const {width:w,height:h}=this.getBoundingClientRect();
    this.place([clamp((x-w*fx)/Math.max(1,document.documentElement.clientWidth-w),0,1),
      clamp((y-h*fy)/Math.max(1,innerHeight-h),0,1)]);
  }
  position(){
    this.aimedAt=null;
    if(this.drop)return true;
    const limit=Math.min(64,Math.max(1,(document.documentElement.scrollHeight-innerHeight)*.4));
    const hero=document.querySelector('.jhero .bit-home');
    const away=hero?hero.getBoundingClientRect().top<(innerWidth>800?0:64):scrollY>=(this.hasAttribute('data-side')?Math.min(24,limit):limit);
    this.toggleAttribute('data-side',away);
    const slot=!away&&document.querySelector('.bit-home')?.getBoundingClientRect();
    this.atDesk=!!slot;
    const dashboard=slot&&(hero||document.querySelector('#dashboard'));
    if(slot&&slot.width&&slot.top>=0&&(dashboard||slot.bottom<innerHeight&&(innerWidth>800||slot.y>=64))){
      if(this.route&&!away)this.shiftRoute(parseFloat(this.style.top)-slot.top);
      this.style.left=slot.left+'px';
      this.style.top=slot.top+'px';
      this.style.width=slot.width+'px';
    }else{
      this.style.left=this.style.top=this.style.width='';
    }
    return away;
  }
  follow(){
    if(this.hidden||this.win?.open||this.drag?.preview)return;
    // The page can finish reporting a checkbox's scroll after the check itself.
    this.cancelTap();
    if(scrollY!==this.messageScroll)this.dismiss();
    const wasAway=this.hasAttribute('data-side');
    // Once docked we only need geometry near the return threshold.
    if(wasAway&&scrollY>24&&!document.querySelector('.jhero')){
      if(this.drop)this.pinScroll=scrollY;
      return;
    }
    const from=this.getBoundingClientRect();
    if(this.drop){
      if(!this.drag&&this.pinScroll>0&&scrollY<=0&&document.documentElement.scrollHeight>innerHeight){
        this.clearPin();
      }
      this.pinScroll=scrollY;
    }
    const away=this.position();
    if(wasAway===away)return;
    this.fly(from,!away&&document.querySelector('#dashboard')?'home':'flight');
  }
  fly(from,kind){
    this.touchLanding?.cancel();
    this.settle();
    if(!this.moving||document.querySelector('dialog[open],.nav-open'))return;
    if(this.dataset.reaction!=='dizzy')delete this.dataset.reaction;
    this.aimedAt=null;
    this.origin=from;
    this.lookX=this.lookY=0;
    this.eyes.removeAttribute('transform');
    this.launch=performance.now();
    this.flightTime=kind==='glide'?660:kind==='home'?800:1150;
    this.setAttribute('data-air',kind);
    this.destination=this.getBoundingClientRect();
    // Keep touch flights on the compositor so scrolling never waits for a 3D frame.
    if(coarse.matches){
      this.flightTime=kind==='home'?600:660;
      const end=this.destination;
      const dx=from.left-end.left+(from.width-end.width)/2;
      const dy=from.top-end.top+(from.height-end.height)/2;
      const bend=clamp(Math.abs(dy)*.12,0,48)*(end.left>innerWidth/2?-1:1);
      const points=Array.from({length:41},(_,i)=>{
        const f=ease(i/40),arc=Math.sin(Math.PI*f);
        const scale=1+(from.width/end.width-1)*(1-f);
        const x=dx*(1-f)+bend*arc;
        const y=dy*(1-f)-Math.min(26,Math.abs(dx)*.12)*arc;
        return {x,y,scale};
      });
      const frames=()=>points.map(({x,y,scale})=>({transform:`translate3d(${x}px,${y}px,0) scale(${scale})`}));
      this.route={points,frames,height:innerHeight};
      const flight=this.touchLanding=this.animate(frames(),{duration:this.flightTime});
      flight.onfinish=()=>{if(this.touchLanding===flight)this.settle(true)};
    }else this.travel(0);
    this.request();
  }
  // The fixed destination moved. Counter that delta now and ease it out over
  // the remaining keyframes, keeping the same clock and current velocity.
  shiftRoute(delta){
    if(!Number.isFinite(delta)||!delta)return;
    const progress=Number(this.touchLanding.currentTime)/this.flightTime;
    if(progress>=1)return;
    const {points,frames}=this.route;
    points.forEach((point,i)=>{
      const remaining=(1-i/(points.length-1))/(1-progress);
      point.y+=delta*ease(Math.min(1,remaining));
    });
    const effect=this.touchLanding.effect;
    if(effect instanceof KeyframeEffect)effect.setKeyframes(frames());
  }
  settle(arrived=false){
    if(!this.launch)return;
    this.route=null;
    if(arrived&&this.dataset.air==='glide'&&!this.dataset.reaction)this.react('land');
    this.launch=0;
    this.touchLanding?.cancel();
    this.style.transform='';
    this.sprite.querySelector('svg').style.transform='';
    this.removeAttribute('data-air');
    this.request();
  }
  travel(f){
    const start=this.origin,end=this.destination;
    const t=ease(f),arc=Math.sin(Math.PI*t);
    const width=start.width+(end.width-start.width)*t;
    const direct=this.dataset.air!=='flight';
    const size=direct?width*(1+.08*arc):width+Math.max(0,Math.min(156,innerWidth*.32)-width)*arc;
    const x=(start.left-end.left+(start.width-end.width)/2)*(1-t);
    const y=(start.top-end.top+(start.height-end.height)/2)*(1-t);
    const drift=direct?0:Math.min(132,innerWidth*.22)*arc;
    const cx=end.left+end.width/2,cy=end.top+end.height/2;
    const rx=size/2,ry=rx*end.height/end.width;
    const tx=clamp(cx+x-drift,rx,innerWidth-rx)-cx;
    const ty=clamp(cy+y+(direct?-32:48)*arc,ry,innerHeight-ry)-cy;
    this.style.transform=`translate3d(${tx}px,${ty}px,0) scale(${size/end.width})`;
  }
  request(){
    if(this.blinkTimer){clearTimeout(this.blinkTimer);this.blinkTimer=0}
    if(!this.frame)this.frame=requestAnimationFrame(now=>this.tick(now));
  }
  gaze(now){
    // A stationary pointer keeps the same target while the eyes ease into place.
    if(this.pointer&&this.pointer!==this.aimedAt){
      const box=this.sprite.getBoundingClientRect();
      const dx=this.pointer.x-box.left-box.width*.5;
      const dy=this.pointer.y-box.top-box.height*.43;
      const distance=Math.hypot(dx,dy,box.width*.45);
      this.targetX=dx/distance;
      this.targetY=dy/distance;
    }
    this.aimedAt=this.pointer;
    const x=this.pointer?this.targetX:0,y=this.pointer?this.targetY:0;
    const blend=1-Math.exp(-Math.min(50,now-(this.lastGaze||0))/65);
    this.lastGaze=now;
    this.lookX+=(x-this.lookX)*blend;
    this.lookY+=(y-this.lookY)*blend;
    if(!this.draw){
      this.eyes.setAttribute('transform',`translate(${8*this.lookX} ${6*this.lookY})`);
    }
    return Math.hypot(this.lookX-x,this.lookY-y)>.002;
  }
  tick(now){
    this.frame=0;
    if(this.hidden||document.hidden||this.drag?.preview)return;
    if(!this.moving)this.stopMotion();
    if(this.launch&&!coarse.matches&&now-this.launch>=this.flightTime)this.settle(true);
    if(this.launch&&document.querySelector('dialog[open],.nav-open'))this.settle();
    if(this.lap)this.traceLap(now);
    let spin=0,bank=0;
    if(this.launch){
      const elapsed=coarse.matches?Number(this.touchLanding?.currentTime||0):now-this.launch;
      const f=clamp(elapsed/this.flightTime,0,1);
      if(!coarse.matches)this.travel(f);
      bank=.22*Math.sin(turn*f);
      if(this.dataset.air==='glide')bank=Math.sign(this.origin.x-this.destination.x)*.32*Math.sin(Math.PI*f);
      if(this.dataset.air==='flight'&&!this.hasAttribute('data-side'))spin=turn*ease(f);
      if(!this.draw)this.sprite.querySelector('svg').style.transform=`rotate(${bank}rad) rotateY(${spin}rad)`;
    }
    const show=this.intro?.frame();
    if(show?.pose==='soar'&&!this.intro.cheered&&this.voice.ended){
      this.intro.cheered=true;
      this.speak(this.intro.exclamation);
    }
    const phase=show?show.t:Math.min(1,Math.max(0,(now-this.reactionStart)/this.reactionTime));
    if(!show&&phase===1&&this.dataset.reaction)delete this.dataset.reaction;
    const tracking=this.moving&&!show&&!this.launch&&!this.lap&&this.gaze(now);
    const active=show||tracking||this.launch||this.lap||this.dataset.reaction;
    const interval=active?16:this.hasAttribute('data-asleep')?98:32;
    const form=this.atDesk&&!this.win&&!this.hasAttribute('data-side')&&this.dataset.preview||this.dataset.stage||'baby';
    if(this.dataset.form!==form)this.dataset.form=form;
    if(this.draw&&(!this.moving||!this.lastDraw||now-this.lastDraw>=interval||this.wasActive&&!active)){
      this.wasActive=!!active;
      const reaction=show?show.pose:this.hasAttribute('data-asleep')||this.win?.dataset.choice==='rest'?'nap':this.moving&&!this.launch?this.dataset.reaction:null;
      const seated=!this.win&&this.atDesk&&!this.hasAttribute('data-side')?
        (this.launch?ease(clamp(((now-this.launch)/this.flightTime-.55)/.45,0,1)):1):0;
      const compact=!this.win&&(this.launch?
        coarse.matches&&Math.max(this.origin.width,this.destination.width)<120:
        !this.atDesk||this.hasAttribute('data-side'));
      const nextBlink=this.draw(this.moving?now/1000:0,this.getAttribute('state'),bank,spin,!!(this.launch||this.lap),this.lookX,this.lookY,reaction,phase,seated,this.dataset.wear,!this.win?.open&&this.hasAttribute('data-studying'),show?'encore':this.moving?this.dataset.effect:null,compact,form);
      this.lastDraw=now;
      if(nextBlink&&this.moving&&!active){
        this.blinkTimer=setTimeout(()=>this.request(),nextBlink);
        return;
      }
    }
    if(this.moving&&(this.draw||active))this.request();
  }
}
customElements.define('study-bit',StudyBit);
