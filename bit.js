const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const modelURL='./bit-flight.js';
const turn=Math.PI*2;
const idleTime=60000;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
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
    <path class="bit-mouth" d="M124 97q6 7 12 0" stroke="#60fff2" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M130 143l-7-7a4 4 0 0 1 7-5 4 4 0 0 1 7 5z" fill="#ff557e"/>
    <g id="hand"><ellipse cx="60" cy="123" rx="12" ry="20" transform="rotate(-24 60 123)"/><ellipse cx="69" cy="117" rx="6" ry="9"/></g>
    <use href="#hand" transform="translate(260) scale(-1 1)"/>
  </g></svg>`;

class StudyBit extends HTMLElement {
  static observedAttributes=['hidden','motion','state'];
  connectedCallback(){
    this.innerHTML=`<button type="button" class="bit-tap" title="Study tips and timer · Drag to move" aria-description="Drag or use the arrow keys to move Bit. Scroll back to the top to send Bit home." aria-label="Ask Bit for a study tip or timer controls" aria-expanded="false" aria-controls="bit-help">
      <span class="bit-model" aria-hidden="true">${vector}</span></button>
      <div id="bit-help" hidden>
        <button class="bit-close" aria-label="Close Bit’s tip">×</button>
        <span class="bit-name" aria-hidden="true">Bit</span>
        <p role="status"></p>
        <small class="bit-listen" hidden>Tap Bit to listen</small>
        <div class="bit-tools"><div class="bit-timer" hidden>
          <button data-bit-start>Start timer</button>
          <div class="bit-session" hidden>
            <b></b><output class="bit-elapsed" aria-live="off"></output>
            <div><button data-bit-toggle></button><button data-bit-reset>Reset</button><button data-bit-finish>Finish</button></div>
          </div>
        </div>
        <button class="bit-action"></button><button class="bit-home-action" hidden>Send home</button></div>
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
    this.mouth=this.querySelector('.bit-mouth');
    this.hint=this.querySelector('small');
    this.lookX=this.lookY=0;
    this.panel=this.querySelector('div');
    this.action=/** @type {HTMLButtonElement} */(this.panel.querySelector('.bit-action'));
    this.homeAction=/** @type {HTMLButtonElement} */(this.panel.querySelector('.bit-home-action'));
    this.homeAction.onclick=()=>{
      this.dismiss(true);
      if(scrollY>0)window.scrollTo({top:0,behavior:this.moving?'smooth':'instant'});
      else this.goHome();
    };
    this.round=0;
    this.playingVideo=false;
    this.voice=new Audio();
    this.voice.volume=.78;
    this.voice.onplaying=()=>{if(!this.voice.paused)this.talking(true)};
    this.voice.onpause=this.voice.onended=this.voice.onwaiting=()=>{
      if(!this.utterance)this.talking(false);
    };
    window.speechSynthesis?.getVoices();
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.stopSpeech()});
    this.reactionStart=-2000;
    this.reactionTime=1550;
    const button=this.button;
    button.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||this.drag)return;
      button.setAttribute('data-pointer','');
      // Moving Bit can expose a draggable link under the original press.
      if(e.pointerType==='mouse'){
        e.preventDefault();
        button.focus({preventScroll:true});
      }
      this.settle();
      const box=this.getBoundingClientRect();
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,
        fx:(e.clientX-box.left)/box.width,fy:(e.clientY-box.top)/box.height};
      this.dragged=false;
      button.setPointerCapture(e.pointerId);
    };
    button.onpointermove=e=>{
      const d=this.drag;
      if(!d||d.id!==e.pointerId)return;
      if(!this.dragged){
        if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return;
        this.dragged=true;
        this.setAttribute('data-dragging','');
      }
      this.pin(e.clientX,e.clientY,d.fx,d.fy);
    };
    button.onlostpointercapture=e=>{
      if(this.drag?.id!==e.pointerId)return;
      this.drag=null;
      this.removeAttribute('data-dragging');
      if(this.dragged)this.land();
    };
    button.onclick=e=>{
      if(!e.detail||!this.dragged)this.respond();
    };
    button.onkeydown=e=>{
      if(e.altKey||e.metaKey||e.ctrlKey)return;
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
    document.addEventListener('pointerdown',e=>{if(e.target instanceof Node&&!this.contains(e.target))this.dismiss()});
    this.addEventListener('focusout',e=>{if(!(e.relatedTarget instanceof Node)||!this.contains(e.relatedTarget))this.dismiss()});
    for(const type of ['pointerdown','keydown','scroll','pointermove']){
      addEventListener(type,()=>this.activity(),{passive:true});
    }
    addEventListener('pointermove',event=>{
      if(!this.moving||event.pointerType==='touch')return;
      this.pointer={x:event.clientX,y:event.clientY};
      this.request();
    },{passive:true});
    const reset=()=>{this.pointer=null;this.request()};
    document.documentElement.addEventListener('pointerleave',reset);
    addEventListener('blur',reset);
    addEventListener('scroll',()=>this.follow(),{passive:true});
    addEventListener('pageshow',()=>this.position());
    addEventListener('resize',()=>{this.landLap();this.settle();this.position();this.positionPanel();this.request()});
    addEventListener('keydown',e=>{
      button.removeAttribute('data-pointer');
      if(e.key==='Escape'){this.dismiss(true);this.settle()}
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
    clearTimeout(this.nap);
    this.nap=setTimeout(()=>{
      this.nap=0;
      if(this.drag||this.win?.open){this.activity();return}
      this.pointer=null;
      this.setAttribute('data-asleep','');
      this.request();
    },idleTime);
  }
  refresh(){
    if(this.hidden||document.hidden){
      this.landLap();
      clearTimeout(this.nap);
      this.nap=0;
      this.dismiss();
    }else if(!this.nap&&!this.hasAttribute('data-asleep'))this.activity();
    if(!this.moving)this.stopMotion();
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
    this.landLap();
    this.pointer=null;
    this.settle();
    this.lookX=this.lookY=0;
    this.eyes.removeAttribute('transform');
    delete this.dataset.reaction;
  }
  react(name,ms=1550){
    if(!this.moving)return;
    this.dataset.reaction=name;
    this.reactionStart=performance.now();
    this.reactionTime=ms;
    this.request();
  }
  setMuted(muted){
    this.muted=muted;
    if(muted)this.stopSpeech();
  }
  talking(active){
    this.toggleAttribute('data-speaking',active);
    this.wordTime=performance.now();
    this.lastDraw=0;
    this.request();
  }
  stopSpeech(){
    this.hint.hidden=true;
    this.voice.pause();
    if(this.utterance){
      this.utterance=null;
      window.speechSynthesis.cancel();
    }
    clearTimeout(this.speechLimit);
    this.talking(false);
  }
  get canSpeak(){return !this.muted&&!this.hidden&&!document.hidden&&!this.playingVideo}
  speak(cue){
    this.stopSpeech();
    if(!this.canSpeak||!navigator.onLine)return false;
    this.voice.src=new URL('./bit-voice/'+cue+'.mp3',import.meta.url).href;
    this.voice.play().catch(()=>{});
    return true;
  }
  readAloud(text,{greeting=false,fallback='',done=null}={}){
    this.stopSpeech();
    if(!this.canSpeak)return false;
    const synth=window.speechSynthesis;
    if(!synth||!window.SpeechSynthesisUtterance)return !!fallback&&this.speak(fallback);
    const line=this.utterance=new SpeechSynthesisUtterance(text);
    const english=synth.getVoices().filter(v=>/^en\b/i.test(v.lang));
    const preferred=/Samantha|Ava|Zira|Aria|Jenny|Victoria|Karen|Moira|Serena|Female/i;
    line.voice=english.find(v=>v.localService&&preferred.test(v.name))||
      english.find(v=>v.localService&&v.default)||english.find(v=>preferred.test(v.name))||null;
    line.lang=line.voice?.lang||'en-US';
    line.pitch=1.18;
    line.rate=1.02;
    line.volume=.82;
    // Old callbacks can arrive after the next tip or after a timer action.
    line.onstart=()=>{
      if(this.utterance!==line)return;
      this.hint.hidden=true;
      this.positionPanel();
      this.talking(true);
    };
    line.onboundary=()=>{if(this.utterance===line)this.wordTime=performance.now()};
    const finish=(error='')=>{
      if(this.utterance!==line)return;
      this.utterance=null;
      clearTimeout(this.speechLimit);
      this.talking(false);
      if(error&&greeting&&!this.panel.hidden){
        this.hint.hidden=false;
        this.positionPanel();
      }else if(error&&fallback)this.speak(fallback);
      else if(done)done();
    };
    line.onend=()=>finish();
    line.onerror=e=>finish(e.error);
    this.speechLimit=setTimeout(()=>this.stopSpeech(),Math.max(15000,text.length*150));
    try{synth.speak(line)}catch{finish('unavailable')}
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
    const phase=turn*t+bend*arc;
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
  celebrate({item,course,quote,cue,done,total,lectures,labs,next,advance,rest}){
    if(this.hidden||document.hidden||this.win?.open)return;
    this.activity();
    this.settle();
    this.dismiss();
    this.position();
    const win=this.win=document.createElement('dialog');
    win.className='bit-win';
    win.setAttribute('aria-labelledby','bit-achievement bit-title');
    win.setAttribute('aria-describedby','bit-quote');
    win.innerHTML=`<button class="bit-close" aria-label="Close celebration">×</button>
      <button class="bit-stage" aria-label="Celebrate with Bit" title="Celebrate with Bit"></button>
      <div id="bit-achievement"></div>
      <h2 id="bit-title"></h2>
      <p id="bit-quote" role="status"></p>
      <div class="bit-progress">
        <div><strong></strong><span></span></div>
        <progress></progress>
        <p></p>
      </div>
      <div class="bit-choices">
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
    win.querySelector('h2').textContent=item.title;
    message.textContent='“'+quote+'”';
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
      const box=win.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)win.close();
    };
    forward.onclick=()=>{
      this.landLap();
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
      const speaking=this.readAloud(message.textContent,{fallback:'next',done:leave});
      departure=setTimeout(leave,speaking?4500:1350);
    };
    pause.onclick=()=>{
      this.landLap();
      stage.disabled=true;
      win.dataset.choice='rest';
      const paused=rest();
      message.textContent='“Good call. Stretch, sip some water, and I’ll keep your place warm.”';
      this.readAloud(message.textContent,{fallback:'rest'});
      this.react('nap');
      upcoming.textContent=paused?'Timer paused · Progress saved':'Your progress is saved.';
      forward.hidden=true;
      pause.textContent='Back to the page';
      pause.onclick=()=>win.close();
    };
    win.onclose=()=>{
      clearTimeout(departure);
      this.landLap();
      this.stopSpeech();
      this.button.append(this.sprite);
      win.remove();
      this.win=null;
      delete this.dataset.reaction;
      this.position();
      this.request();
    };
    this.append(win);
    const stage=/** @type {HTMLButtonElement} */(win.querySelector('.bit-stage'));
    stage.append(this.sprite);
    stage.onclick=()=>this.victoryLap(stage);
    win.showModal();
    this.readAloud(win.querySelector('#bit-achievement').textContent+'! '+quote,{fallback:cue});
    this.react(lecture?'lecture':'lab',2400);
  }
  respond(){
    if(!this.panel.hidden&&!this.hint.hidden){
      this.react('wave');
      this.readAloud(this.bubbleText);
      return;
    }
    const choices=[];
    const add=(target,message,label)=>{
      if(target)choices.push({target,message,label});
    };
    const reading=document.querySelector('.lesson .pages');
    if(reading)add(reading,`I found your reading! ${reading.textContent}`,'Show reading');
    add(document.querySelector('.study-top a.action'), 'Ready for your next study session?','Continue studying');
    add(document.querySelector('#new-plan'), 'Want to pick a time for your next lecture?','Plan a lecture');
    add(document.querySelector('.schedule li:has(input:not(:checked)) a'), 'Here’s a lecture you haven’t checked off yet.','Open lecture');
    add(document.querySelector('.steps a:last-child'), 'Ready to move on? I’ll show you what’s next.','Go to next page');
    add(document.querySelector('.resume:not([hidden])'),'I saved your place. Want to pick up where you left off?','Resume lecture');
    add(document.querySelector('[data-search]'),'Hi, I’m Bit! I can find a lecture, lab or paper for you.','Search courses');
    if(!document.querySelector('#dashboard'))add(document.querySelector('#sidebar a[href$="/dashboard/"]'),'Every little bit counts. Want to see your progress?','My study');
    add(document.querySelector('.brand'),'Feeling curious? Let’s explore the six courses.','Browse courses');
    const {target,message,label}=choices[this.round%choices.length];
    this.react(['wave','wink','bounce','hug'][this.round++%4]);
    this.say(message,{label,run:()=>{
      if(target===reading)target.scrollIntoView({block:'center',behavior:this.moving?'smooth':'instant'});
      else target.click();
    }});
  }
  say(message,{label='',run=null,timeout=0,course='',title=''}={}){
    clearTimeout(this.dismissTimer);
    this.homeAction.hidden=!!timeout||!this.hasAttribute('data-side')||!document.querySelector('#dashboard');
    this.panel.querySelector('.bit-timer').toggleAttribute('hidden',!!timeout);
    this.panel.hidden=false;
    this.button.setAttribute('aria-expanded','true');
    const text=this.panel.querySelector('p');
    text.textContent=message;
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
        if(this.utterance||this.panel.matches(':focus-within,:hover'))this.dismissTimer=setTimeout(close,1000);
        else this.dismiss();
      };
      this.dismissTimer=setTimeout(close,timeout);
    }
    this.bubbleText=[message,course?course.replaceAll(' · ','. ')+'.':'',title].filter(Boolean).join(' ').trim();
    this.readAloud(this.bubbleText,{greeting:!!timeout});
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
  dismiss(focus=false){
    clearTimeout(this.dismissTimer);
    if(this.panel.hidden)return;
    if(this.utterance||!this.hint.hidden)this.stopSpeech();
    this.panel.hidden=true;
    this.button.setAttribute('aria-expanded','false');
    if(focus)this.button.focus({preventScroll:true});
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
    else this.react('land');
  }
  goHome(){
    const from=this.getBoundingClientRect();
    this.clearPin();
    this.position();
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
  }
  place(point){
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
    if(this.drop)return true;
    const limit=Math.min(64,Math.max(1,(document.documentElement.scrollHeight-innerHeight)*.4));
    const away=scrollY>=(this.hasAttribute('data-side')?Math.min(24,limit):limit);
    this.toggleAttribute('data-side',away);
    const slot=!away&&document.querySelector('.bit-home')?.getBoundingClientRect();
    this.atDesk=!!slot;
    if(slot&&slot.width&&slot.top>=0&&slot.bottom<innerHeight&&innerWidth>800){
      this.style.left=slot.left+'px';
      this.style.top=slot.top+'px';
      this.style.width=slot.width+'px';
    }else{
      this.style.left=this.style.top=this.style.width='';
    }
    return away;
  }
  follow(){
    if(this.hidden)return;
    // The page can finish reporting a checkbox's scroll after the check itself.
    if(scrollY!==this.messageScroll)this.dismiss();
    const wasAway=this.hasAttribute('data-side');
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
    this.settle();
    if(!this.moving||document.querySelector('dialog[open],.nav-open'))return;
    delete this.dataset.reaction;
    this.origin=from;
    this.lookX=this.lookY=0;
    this.eyes.removeAttribute('transform');
    this.launch=performance.now();
    this.flightTime=kind==='glide'?660:kind==='home'?800:1150;
    this.setAttribute('data-air',kind);
    this.destination=this.getBoundingClientRect();
    this.travel(0);
    this.request();
  }
  settle(arrived=false){
    if(!this.launch)return;
    if(arrived&&this.dataset.air==='glide'&&!this.dataset.reaction)this.react('land');
    this.launch=0;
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
    if(!this.frame)this.frame=requestAnimationFrame(now=>this.tick(now));
  }
  gaze(now){
    let x=0,y=0;
    if(this.pointer){
      const box=this.sprite.getBoundingClientRect();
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
    if(!this.moving)this.stopMotion();
    if(this.launch&&now-this.launch>=this.flightTime)this.settle(true);
    if(this.launch&&document.querySelector('dialog[open],.nav-open'))this.settle();
    if(this.lap)this.traceLap(now);
    let spin=0,bank=0;
    if(this.launch){
      const f=Math.max(0,(now-this.launch)/this.flightTime);
      this.travel(f);
      bank=.22*Math.sin(turn*f);
      if(this.dataset.air==='glide')bank=Math.sign(this.origin.x-this.destination.x)*.32*Math.sin(Math.PI*f);
      if(this.dataset.air==='flight'&&!this.hasAttribute('data-side'))spin=turn*ease(f);
      if(!this.draw)this.sprite.querySelector('svg').style.transform=`rotate(${bank}rad) rotateY(${spin}rad)`;
    }
    const phase=Math.min(1,Math.max(0,(now-this.reactionStart)/this.reactionTime));
    if(phase===1&&this.dataset.reaction)delete this.dataset.reaction;
    if(this.moving&&!this.launch)this.gaze(now);
    const speaking=this.moving&&this.hasAttribute('data-speaking');
    const beat=(now-this.wordTime)/1000;
    const mouth=speaking?Math.max(0,.43+.44*Math.sin(beat*29)+.18*Math.cos(beat*43)):0;
    if(!this.draw){
      this.mouth.setAttribute('d',mouth<.12?'M124 97q6 7 12 0':`M124 97q6 -3 12 0q-6 ${5+mouth*15} -12 0Z`);
    }
    if(this.draw&&(this.launch||!this.moving||!this.lastDraw||now-this.lastDraw>=(this.hasAttribute('data-asleep')?100:40))){
      const reaction=this.hasAttribute('data-asleep')||this.win?.dataset.choice==='rest'?'nap':this.moving&&!this.launch?this.dataset.reaction:null;
      const seated=!this.win&&this.atDesk&&!this.hasAttribute('data-side')?
        (this.launch?ease(clamp(((now-this.launch)/this.flightTime-.55)/.45,0,1)):1):0;
      this.draw(this.moving?now/1000:0,this.getAttribute('state'),bank,spin,!!(this.launch||this.lap),this.lookX,this.lookY,reaction,phase,seated,mouth);
      this.lastDraw=now;
    }
    if(this.launch||this.lap||(this.moving&&(this.draw||speaking||this.dataset.reaction)))this.request();
  }
}
customElements.define('study-bit',StudyBit);
