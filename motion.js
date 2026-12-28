// Detect a short series of alternating impulses. No sensor samples leave this page.
export function shakeDetector(){
  let peak,gravity;
  return ({acceleration,accelerationIncludingGravity,timeStamp:now})=>{
    const raw=acceleration?.x==null;
    const vector=raw?accelerationIncludingGravity:acceleration;
    if(!vector||![vector.x,vector.y,vector.z].every(Number.isFinite))return false;
    let {x,y,z}=vector;
    if(raw){
      if(!gravity||now-gravity.at>500){
        gravity={x,y,z,at:now};
        peak=null;
        return false;
      }
      x-=gravity.x;y-=gravity.y;z-=gravity.z;
      const blend=Math.min(1,(now-gravity.at)/300);
      gravity={x:gravity.x+blend*x,y:gravity.y+blend*y,z:gravity.z+blend*z,at:now};
    }
    const strength=Math.hypot(x,y,z);
    if(strength<11)return false;
    if(!peak||now-peak.at>310||now-peak.start>900){
      peak={x,y,z,strength,start:now,at:now,turns:0};
      return false;
    }
    if(now-peak.at<55||x*peak.x+y*peak.y+z*peak.z>-.5*strength*peak.strength)return false;
    if(peak.turns===2){peak=null;return true}
    peak={x,y,z,strength,start:peak.start,at:now,turns:peak.turns+1};
    return false;
  };
}

export function supportsMotion(){
  return window.isSecureContext&&navigator.maxTouchPoints>0&&!!window.DeviceMotionEvent;
}

// Some browsers only grant motion access from a user-initiated control.
export function motionPermission(form){
  if(!supportsMotion()||typeof DeviceMotionEvent['requestPermission']!=='function')return;
  const row=document.createElement('div');
  row.className='motion-access';
  row.innerHTML='<button type="button" class="plain">Allow motion access for Bit</button><span role="status"></span>';
  const button=row.querySelector('button'),status=row.querySelector('span');
  button.onclick=async()=>{
    button.disabled=true;
    try{
      const allowed=await DeviceMotionEvent['requestPermission']()==='granted';
      status.textContent=allowed?'Motion access allowed.':'Motion access is off. Touch still works.';
      button.hidden=allowed;
      if(allowed)window.dispatchEvent(new Event('bit-motion-granted'));
    }catch{status.textContent='Motion access unavailable. Touch still works.'}
    finally{button.disabled=false}
  };
  form.append(row);
}
