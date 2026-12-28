const play=[
  ['butterfly','wave','🦋'],['cookie','hug','🍪'],['sneeze','bounce','💨'],
  ['build','bounce','🔧 💻'],['cube','wink','🧩'],['edge','peek','👀'],
  ['balance','dizzy','📗'],['draw','heart','♡'],['cable','dizzy','🎧'],
  ['error','wink','404 · Brain not found'],['hands','wink','✧']
];
const kindness=[
  ['cuddle','hug','💗','Sending a little hug.'],
  ['joke','wink','🤓','Why was the computer cold? It left its Windows open.'],
  ['flower','wave','🌷','I grew this for you.'],
  ['breathe','hug','◯','One slow breath together.'],
  ['note','wave','You got this!','A little note for you.'],
  ['party','dance','🎉','Tiny dance break!']
];
const konami='↑↑↓↓←→←→BA';
const arrows={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'};
export function companion(bit){
  let code='',hits=[],heart=0,last=Date.now(),next=30000,tilted=false;
  const free=()=>bit.moving&&!bit.drag&&!bit.launch&&!bit.playingVideo&&!bit.win?.open&&
    !bit.hasAttribute('data-studying')&&!document.querySelector('dialog[open],.nav-open');
  function show(effect,pose,icon,message='',cue='',duration=3200){
    if(bit.hidden||bit.win?.open)return;
    bit.dismiss(true);
    if(cue||message)bit.activity();
    if(bit.moving){
      bit.react(pose,duration,true);
      bit.dataset.effect=effect;
      const layer=document.createElement('span');
      layer.className='bit-prop';
      layer.setAttribute('aria-hidden','true');
      layer.textContent=icon;
      bit.button.append(layer);
      setTimeout(()=>{layer.remove();if(!bit.button.querySelector('.bit-prop'))delete bit.dataset.effect},duration);
    }
    if(message)bit.say(message,{timeout:duration+900,cue});
    else if(cue)bit.speak(cue);
  }
  const arcade=()=>show('arcade','spin','★ 1UP ★','','joy',4500);
  const sequence=key=>{
    code=(code+key).slice(-10);
    if(code===konami){arcade();code='';return true}
    return false;
  };
  const secretKey=e=>{
    if(arrows[e.key]||/^[ba]$/i.test(e.key))return sequence(arrows[e.key]||e.key.toUpperCase());
    return false;
  };
  const specialTap=({fx:x,fy:y})=>{
    const now=Date.now();
    if(hits.length&&(now-hits.at(-1).now>340||Math.hypot(x-hits[0].x,y-hits[0].y)>.13))hits=[];
    hits.push({now,x,y});
    if(hits.length===7){hits=[];show('burst','lecture','✦','','hiccup');return true}
    if(!bit.atDesk||bit.hasAttribute('data-pinned')||bit.hasAttribute('data-side')||bit.button.offsetWidth<145)return false;
    const left=x<.24,right=x>.76;
    if((left||right)&&document.querySelector(".tiny-room")){
      const part=y<.38?0:y<.65?1:2;
      if(sequence((left?['↑','←','B']:['↓','→','A'])[part]))return true;
      const item=(left?[
        ['book','wink','📚','One page at a time.'],
        ['terminal','wave','> hello_','Boot complete!','curious'],
        ['garden','heart','💦','A sip for our little sprout.']
      ]:[
        ['trophy','spin','🏆',bit.prizes||'Saving a spot for your first trophy.'],
        ['coffee','bounce','☕','One tiny latte!','hiccup'],
        y>.84?['cat','wave','🐾','Prrrr!']:['bed','nap','💤','Power nap…','yawn']
      ])[part];
      show(...item);return true;
    }
    if(y>.48&&y<.61&&Math.abs(x-.5)>.09){magic('kiss');return true}
    if(y<.395){show('pat','hug','💕','','hum');return true}
    if(y>.62&&y<.81&&Math.abs(x-.5)<.09){
      const choices=[...kindness,['company','hug','🫶','I’m just happy we’re hanging out.'],['proud','heart','✨',bit.bond?'Look at us! '+bit.bond+' study days together.':'You showed up. That counts.']];
      if(bit.bond>=1)choices.push(['sneeze','bounce','💨','Oh! Pixel dust.']);
      if(bit.bond>=2)choices.push(['bond','heart','💞','Two little study buddies!']);
      if(bit.bond>=5)choices.push(['besties','hug','🌟','My favorite study partner.']);
      const item=choices[heart++%choices.length];
      show(...item,({party:'joy',company:'company',sneeze:'sneeze'})[item[0]]||'aww',item[0]==='breathe'?5000:3200);return true;
    }
    if(y>.61){show('poke','laugh','✨','','bashful');return true}
    return false;
  };
  const magic=(name)=>{
    const effects={
      kiss:['kiss','heart','💗','','kiss'],rub:['rub','nap','💕','','sigh'],
      cover:['cover','peek','🙈','','curious'],circle:['circle','spin','🌈','','whee'],
      love:['love','hug','💗','','aww'],corner:['corner','peek','👀','','curious']
    };
    show(...effects[name]);
  };
  const tilt=event=>{
    const a=event.accelerationIncludingGravity;
    if(!a||!free()||!bit.panel.hidden||bit.dataset.reaction)return;
    const sign=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1?-1:1;
    const x=sign*a.x,y=sign*a.y;
    if(Math.abs(x)<3&&y<3)tilted=false;
    if(tilted||Math.hypot(x,y)>11||Math.abs(a.z)>7)return;
    if(y>8||Math.abs(x)>6){
      tilted=true;
      show(y>8?'inverted':x>0?'right':'left','wink','?','','curious',2200);
    }
  };
  for(const name of ['pointerdown','pointermove','keydown','scroll'])addEventListener(name,()=>{last=Date.now()},{passive:true});
  setInterval(()=>{
    if(!free()||!bit.panel.hidden||bit.dataset.reaction||!bit.voice.paused||bit.hasAttribute('data-asleep'))return;
    if(Date.now()-last<next)return;
    next=24000+Math.random()*20000;
    last=Date.now();
    show(...play[Math.floor(Math.random()*play.length)]);
  },5000);
  return {magic,tilt,specialTap,secretKey,reset:()=>{hits=[]}};
}

// Recognize closed strokes drawn on Bit, including the notch between two lobes.
export function shape(points){
  if(points.length<9)return '';
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const l=Math.min(...xs),t=Math.min(...ys),w=Math.max(...xs)-l,h=Math.max(...ys)-t;
  if(Math.min(w,h)<38||Math.max(w,h)>2*Math.min(w,h))return '';
  const end=points.at(-1);
  if(Math.hypot(end.x-xs[0],end.y-ys[0])>.36*Math.min(w,h))return '';
  const normalized=points.map(p=>[(p.x-l)/w,(p.y-t)/h]);
  const sectors=new Set(normalized.map(([x,y])=>Math.floor(Math.atan2(y-.5,x-.5)*4/Math.PI)));
  if(sectors.size<6)return '';
  return normalized.some(([x,y])=>Math.abs(x-.5)<.14&&y>.12&&y<.5)?'love':'circle';
}
