import {TouchStick} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@bc41e8a06e061bb734453989df5c85c96525a3ad/engine/controller/input/TouchStick.js';
import {SwipeInertia} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@bc41e8a06e061bb734453989df5c85c96525a3ad/engine/controller/input/SwipeInertia.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Invisible floating movement (Engine TouchStick) and right-side swipe delta.
// Keep the existing Engine InputManager contract and multi-pointer capture.
// One relative distance factor works indoors and outdoors without abrupt zoom changes.
// Shared safe ranges: outdoor approx 11..26m; indoor approx 3.6..8.5m.
const MIN_ZOOM_FACTOR=Math.max(11/19,3.5/6.2);
const MAX_ZOOM_FACTOR=Math.min(27/19,8.5/6.2);
export class InvisibleTouchAdapter {
 constructor(movePad,cameraPad){
  this.movement=new TouchStick({pad:movePad,radius:64,deadzone:.08});
  this.cameraPad=cameraPad;this.active=true;
  this.cameraPointers=new Map();this.pinchDistance=0;this.zoomFactor=1;
  this.dragX=0;this.dragY=0;
  // Play camera feel: light flicks coast, fine adjustments still stop immediately.
  this.inertia=new SwipeInertia({threshold:180,decay:1,stopSpeed:10,maxSpeed:300,windowMs:100,idleMs:100});
  this.listeners=[
   ['pointerdown',e=>{
    if(!this.active||this.cameraPointers.has(e.pointerId)||this.cameraPointers.size>=2)return;
    e.preventDefault();
    this.cameraPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(this.cameraPointers.size===1){this.inertia.begin(e.clientX,e.clientY,e.timeStamp);this.researchGesture=this.researchLog?{start:e.timeStamp,moveAtStart:this.movement.pointerId!==null,overlap:this.movement.pointerId!==null,moves:0,sameTime:0,reverseTime:0,lastEvent:e.timeStamp,maxGap:0,maxFrameGap:0}:null;}
    if(this.cameraPointers.size===2){
     if(this.researchLog)this.emitResearch('pinch-start',e.timeStamp,null);
     this.inertia.clear();
     this.dragX=0;this.dragY=0;
     this.pinchDistance=this.measurePinch();
    }
    try{cameraPad.setPointerCapture?.(e.pointerId)}catch(_){}
   }],
   ['pointermove',e=>{
    const prev=this.cameraPointers.get(e.pointerId);
    if(!this.active||!prev)return;
    e.preventDefault();
    if(this.cameraPointers.size===1){
     this.dragX+=e.clientX-prev.x;this.dragY+=e.clientY-prev.y;
     if(this.researchGesture){const g=this.researchGesture,d=e.timeStamp-g.lastEvent;g.moves++;g.sameTime+=Number(d===0);g.reverseTime+=Number(d<0);g.maxGap=Math.max(g.maxGap,d);g.lastEvent=e.timeStamp;g.overlap||=this.movement.pointerId!==null;}
     this.inertia.move(e.clientX,e.clientY,e.timeStamp);
    }
    this.cameraPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(this.cameraPointers.size===2){
     const distance=this.measurePinch();
     if(this.pinchDistance>4&&distance>4){
      this.zoomFactor=clamp(this.zoomFactor*this.pinchDistance/distance,MIN_ZOOM_FACTOR,MAX_ZOOM_FACTOR);
     }
     this.pinchDistance=distance;
    }
   }],
   ['pointerup',e=>this.endCameraPointer(e)],
   ['pointercancel',e=>this.endCameraPointer(e)],
   ['lostpointercapture',e=>this.endCameraPointer(e)]
  ];
  cameraPad.style.touchAction='none';
  for(const [name,handler] of this.listeners)cameraPad.addEventListener(name,handler);
 }
 measurePinch(){
  if(this.cameraPointers.size!==2)return 0;
  const [a,b]=[...this.cameraPointers.values()];
  return Math.hypot(a.x-b.x,a.y-b.y);
 }
 endCameraPointer(e){
  if(!this.cameraPointers.has(e.pointerId))return;
  const single=this.cameraPointers.size===1;
  this.cameraPointers.delete(e.pointerId);
  if(single&&e.type==='pointerup'){
   const samples=this.researchLog?this.inertia.samples.map(s=>({...s})):null;
   this.inertia.release(e.timeStamp);
   if(this.researchLog)this.emitResearch(e.type,e.timeStamp,samples);
  }
  else{if(this.researchLog)this.emitResearch(single?e.type:'pinch',e.timeStamp,null);this.inertia.clear();this.dragX=0;this.dragY=0;}
  // A pinch transition never seeds momentum for the remaining finger.
  this.pinchDistance=0;
  try{if(this.cameraPad.hasPointerCapture?.(e.pointerId))this.cameraPad.releasePointerCapture(e.pointerId)}catch(_){}
 }
 poll(){
  const move=this.movement.poll();
  return {moveX:move.x,moveY:move.y,cameraX:0,cameraY:0,reset:false};
 }
 emitResearch(type,t,samples){
  const g=this.researchGesture;if(!g)return;
  this.researchGesture=null;
  const i=this.inertia;
  this.researchLog({...g,type,t,moveAtEnd:this.movement.pointerId!==null,overlap:g.overlap||this.movement.pointerId!==null,samples,initialSpeed:type==='pointerup'?Math.hypot(i.vx,i.vy):0,settings:{threshold:i.threshold,decay:i.decay,stopSpeed:i.stopSpeed,maxSpeed:i.maxSpeed,windowMs:i.windowMs,idleMs:i.idleMs}});
 }
 takeCameraDrag(now=performance.now()){
  if(this.researchLog){
   const g=this.researchGesture;if(g){g.overlap||=this.movement.pointerId!==null;if(this.researchLastFrame!=null)g.maxFrameGap=Math.max(g.maxFrameGap,now-this.researchLastFrame);}
   this.researchLastFrame=now;
  }
  const coast=this.inertia.take(now);
  const drag={x:this.dragX+coast.x,y:this.dragY+coast.y};
  this.dragX=0;this.dragY=0;return drag;
 }
 resetZoom(){this.zoomFactor=1;}
 clear(){
  if(this.researchLog)this.emitResearch('clear',performance.now(),null);
  this.movement.clear();
  const ids=[...this.cameraPointers.keys()];
  this.cameraPointers.clear();
  this.inertia.clear();
  this.dragX=0;this.dragY=0;this.pinchDistance=0;
  for(const id of ids){
   try{if(this.cameraPad.hasPointerCapture?.(id))this.cameraPad.releasePointerCapture(id)}catch(_){}
  }
 }
 pause(){this.active=false;this.movement.pause();this.clear();}
 resume(){this.movement.resume();this.active=true;}
 dispose(){
  this.pause();this.movement.dispose();
  for(const [name,handler] of this.listeners)this.cameraPad.removeEventListener(name,handler);
  this.listeners=[];
 }
}

// Upstream iOS WebView guard. Only gestures beginning on game controls are captured.
export function mountGameScrollGuard(view){
const gameTouchIds=new Set();
if(view){
 const touchStart=event=>{
  for(const touch of event.changedTouches)gameTouchIds.add(touch.identifier);
 };
 const touchMove=event=>{
  if(!event.cancelable||!gameTouchIds.size)return;
  for(const touch of event.changedTouches){
   if(gameTouchIds.has(touch.identifier)){event.preventDefault();return;}
  }
 };
 const touchEnd=event=>{
  for(const touch of event.changedTouches)gameTouchIds.delete(touch.identifier);
 };
 for(const zone of [view.movePad,view.cameraPad])
  zone.addEventListener('touchstart',touchStart,{passive:true});
 document.addEventListener('touchmove',touchMove,{capture:true,passive:false});
 document.addEventListener('touchend',touchEnd,{capture:true,passive:true});
 document.addEventListener('touchcancel',touchEnd,{capture:true,passive:true});
 window.addEventListener('blur',()=>gameTouchIds.clear());
 window.addEventListener('pagehide',()=>gameTouchIds.clear());
}

}
