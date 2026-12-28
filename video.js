import { data,write,events,localKey,read,put } from './store.js';
import { guest } from './cloud.js';
import { playbackDelta } from './activity.js';

const tab=crypto.randomUUID();
const lease=localKey('playing');
const {course,lecture}=document.body.dataset;
const id=course+':lecture-'+lecture;
const task=window['studyCatalog'].tasks[id];
let youtube,previous,interval,session,lastSave=0,position;
function announce(state){events.dispatchEvent(new CustomEvent('video',{detail:state}))}
function store(){
  if(position)write('positions',position,false);
  if(session?.spans.length)write('sessions',session,false);
  lastSave=Date.now();
}
export function stopVideo(){
  clearInterval(interval);
  if(session)store();
  session=previous=position=null;
  if(read(lease)?.startsWith(tab))put(lease,null);
  announce('paused');
}
function sample(){
  if(!youtube||youtube.getPlayerState()!==1){stopVideo();return}
  const at=Date.now();
  const current={at,playing:true,position:youtube.getCurrentTime(),rate:youtube.getPlaybackRate()};
  if(!Number.isFinite(current.position))return;
  const [other,until]=(read(lease)||'').split('|');
  if((other&&other!==tab&&Number(until)>at)||(!data.timers.main?.deleted&&data.timers.main?.started)){
    previous=null;
    announce('other');return;
  }
  put(lease,tab+'|'+(at+4500));
  if(!session){
    session={...task,id:crypto.randomUUID(),spans:[],source:'youtube'};
    position={id,coverage:[...(data.positions[id]?.coverage||[])]};
  }
  const elapsed=playbackDelta(previous,current);
  if(elapsed){
    const last=session.spans.at(-1);
    if(last?.[1]===previous.at)last[1]=at;
    else session.spans.push([previous.at,at]);
    const ranges=[...position.coverage,[previous.position,current.position]].sort((a,b)=>a[0]-b[0]);
    const merged=[];
    for(const range of ranges){
      const tail=merged.at(-1);
      if(tail&&tail[1]+.05>=range[0])tail[1]=Math.max(tail[1],range[1]);
      else merged.push([...range]);
    }
    position.coverage=merged.slice(0,1000);
    announce('lecture');
  }
  position.position=current.position;
  position.duration=youtube.getDuration()||0;
  previous=current;
  if(at-lastSave>8000)store();
}
export function readyVideo(player){
  youtube=player;
  const saved=data.positions[id];
  if(saved?.position>1&&(!saved.duration||saved.position<saved.duration-2))player.seekTo(saved.position,true);
  announce('ready');
}
export function videoState(player,state){
  youtube=player;
  // Guests have no study history, but Bit should still go quiet during playback.
  if(guest){announce(state===1?'playing':state===3?'buffering':'paused');return}
  if(state===1){announce('playing');clearInterval(interval);sample();interval=setInterval(sample,1000)}
  else if(state!==3){stopVideo()}
  else{clearInterval(interval);previous=null;if(session)store();announce('buffering')}
}
addEventListener('pagehide',stopVideo);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&session)store()});
