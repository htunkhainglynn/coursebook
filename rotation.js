export function rotation(canvas,spin,bit,request=()=>{}){
  const tau=2*Math.PI;
  let drag,turn,yaw=0;
  function labelSpin(){
    spin.textContent=turn?'Stop':bit.moving?'360°':'Turn';
    spin.setAttribute('aria-label',turn?'Stop rotation':bit.moving?'Rotate Bit 360°':'Turn Bit 90°');
  }
  function setAngle(radians){
    turn=null;labelSpin();
    yaw=((radians%tau)+tau)%tau;
    canvas.setAttribute('aria-valuenow',String(Math.round(yaw*360/tau)%360));
    request();
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,yaw};
    setAngle(yaw);
  };
  canvas.onpointermove=e=>{
    if(drag?.id===e.pointerId)setAngle(drag.yaw+(e.clientX-drag.x)*tau/canvas.clientWidth);
  };
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    setAngle(yaw+delta*(e.deltaMode===0?.009:.16));
  },{passive:false});
  canvas.onkeydown=e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    const delta={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
    if(!delta&&e.key!=='Home'&&e.key!=='End')return;
    e.preventDefault();
    setAngle(delta?yaw+delta*tau/12:e.key==='End'?359*tau/360:0);
  };
  spin.onclick=()=>{
    if(!bit.moving){setAngle(yaw+tau/4);return}
    if(turn){setAngle(yaw);return}
    turn={start:performance.now(),from:yaw};
    labelSpin();
    request();
  };
  canvas.setAttribute('role','slider');
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label','Rotate Bit');
  canvas.setAttribute('aria-description','Drag sideways, scroll, or use the arrow keys. Home faces forward.');
  canvas.setAttribute('aria-valuemin','0');
  canvas.setAttribute('aria-valuemax','359');
  spin.hidden=false;
  setAngle(0);
  function angle(time){
    const move=bit.moving;
    if(turn){
      const f=move?Math.min(1,Math.max(0,(time-turn.start)/1800)):1;
      yaw=turn.from+tau*(.5-.5*Math.cos(Math.PI*f));
      if(f===1){yaw=turn.from;turn=null;labelSpin()}
    }
    return yaw;
  }
  return {angle,get active(){return !!(drag||turn)},reset:()=>setAngle(yaw)};
}
