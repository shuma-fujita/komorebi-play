import {mountGameLog} from './game-log.js?v=20270103-musashino-v1';
import {mountStationSearch} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@ca2e78243d3b7e1e59a25869752fb1dcb866e749/komorebi3d/station-search.js';
import {createMapWarp} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@ca2e78243d3b7e1e59a25869752fb1dcb866e749/komorebi3d/map-warp.js';
import {mountSearchUI} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@ca2e78243d3b7e1e59a25869752fb1dcb866e749/komorebi3d/search-ui.js';
import {createFrameRateMeter} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@017111601ca5a63ab19f97de1f2d9236aa9612ed/engine/graphics/renderer/FrameRateMeter.js';
import {createFrameRateIndicator} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@ca2e78243d3b7e1e59a25869752fb1dcb866e749/komorebi3d/frame-rate-indicator.js';

import {InputManager} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@017111601ca5a63ab19f97de1f2d9236aa9612ed/engine/controller/input/InputManager.js';
import {FollowCameraRig} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@017111601ca5a63ab19f97de1f2d9236aa9612ed/engine/graphics/camera/FollowCameraRig.js';
import {GroundBounds} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@017111601ca5a63ab19f97de1f2d9236aa9612ed/engine/world/collision/GroundBounds.js';
import {CollisionWorld2D} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@017111601ca5a63ab19f97de1f2d9236aa9612ed/engine/world/collision/CollisionWorld2D.js';
import {CharacterMotionCore2D} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@017111601ca5a63ab19f97de1f2d9236aa9612ed/engine/world/core/CharacterMotionCore2D.js';
import {createMeshGeometry} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@017111601ca5a63ab19f97de1f2d9236aa9612ed/engine/graphics/renderer/MeshRenderSnapshot.js';
import {createWorldView} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@ca2e78243d3b7e1e59a25869752fb1dcb866e749/komorebi3d/world-view.js';
import {createWorldEnvironment} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@ca2e78243d3b7e1e59a25869752fb1dcb866e749/komorebi3d/world-environment.js';
import {createMapCoordinateFrame} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@ca2e78243d3b7e1e59a25869752fb1dcb866e749/komorebi3d/maps/map-coordinates.js';
import {createCoverageConstraint} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@ca2e78243d3b7e1e59a25869752fb1dcb866e749/komorebi3d/maps/map-coverage.js';
import {createMapMotion} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@ca2e78243d3b7e1e59a25869752fb1dcb866e749/komorebi3d/maps/map-motion.js';
import {createForestSimulation,CAFE_X,CAFE_Z,HOUSE_UPPER_FLOOR_Y} from './forest-simulation.js?v=facade-ratio-20261217';
import {createActorGeometry} from './actor-geometry.js';
import {InvisibleTouchAdapter,mountGameScrollGuard} from './play-touch.js?v=camera-near-v1';
import {createGameView,mountRuntimeStatusPanel,mountTestControlsPanel} from './dev-panel-components.js?v=all-tenants-20261228';
import {mountLocalStorageManager} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@ca2e78243d3b7e1e59a25869752fb1dcb866e749/komorebi3d/local-storage-panel.js';
import {mountDefaultPanelLayoutEditor} from './dev-panel-layout.js';
import {mountEnginePanel} from './engine-panel.js';
import {mountAtmosphereTabs} from './atmosphere-panel.js?v=facade-ratio-20261217';
import {mountSkyGlobePreview,prepareFusionFrame} from './atmosphere-preview.js?v=camera-near-v1';
import {UNIVERSE_DEFAULTS} from './universe-panel.js?v=moon-default-v2';
import {restoreUniverseSettings,saveUniverseSettings} from './universe-settings.js';
import {restorePlaySettings,savePlaySettings} from './play-settings.js';
import {mountBuilderConnection} from './builder-connection.js?v=search-minimal-20270102';
window.__komorebiModuleStarted=true;
const $=id=>document.getElementById(id);
const stationInput=mountSearchUI($('play-surface'));
const gameLog=mountGameLog($('play-surface'), '20270103-musashino-v1');
let warpLog=null,warpSequence=0;
function finishWarpLog(){if(warpLog){clearTimeout(warpLog.timer);warpLog=null;}}
function mapLog(side,message){
 if(/失敗|エラー/.test(message))gameLog.write(side+' '+message,'error');
 if(!warpLog||!warpLog.pending.has(side))return;
 if(/MVT初期地図描画/.test(message)){
  gameLog.write(side+' '+message);warpLog.pending.delete(side);
  if(!warpLog.pending.size){gameLog.write('ワープ先の初回描画完了');finishWarpLog();}
 }else if(/MVT取得失敗|MVT生成失敗/.test(message)){
  gameLog.write('ワープ中の地図処理失敗: '+side,'error');
 }else if(/MVT表示|MVT配信/.test(message)&&!warpLog.reported.has(side)){
  warpLog.reported.add(side);gameLog.write(side+' '+message);
 }
}

const view=createGameView(document.querySelector('.landscape-game'));
const engineInputAdapter=new InvisibleTouchAdapter(view.movePad,view.cameraPad),inputManager=new InputManager(engineInputAdapter);
let cameraSensitivity=.0055;
// Explicit, session-only tuning access for the same-origin research iframe.
if(new URLSearchParams(location.search).get('controllerResearch')==='1'&&window.parent!==window){
 try{
  if(window.parent.location.origin===location.origin&&window.parent.location.pathname.startsWith('/chappy-devkit/controller-research/')){
   const ranges={threshold:[0,400],decay:[.12,10],stopSpeed:[1,100],maxSpeed:[50,3000],windowMs:[20,380],idleMs:[20,380],cameraSensitivity:[.001,.015]};
   const researchRows=[];let researchSeq=0;
   engineInputAdapter.researchLog=row=>{researchRows.push({...row,seq:++researchSeq});if(researchRows.length>150)researchRows.shift();};
   const get=()=>Object.fromEntries(Object.keys(ranges).map(k=>[k,k==='cameraSensitivity'?cameraSensitivity:engineInputAdapter.inertia[k]]));
   Object.defineProperty(window,'komorebiControllerResearch',{value:Object.freeze({
    get,
    diagnostics:()=>structuredClone(researchRows),
    clearDiagnostics:()=>{researchRows.length=0;},
    set(values){
     const next=get();
     for(const k of Object.keys(ranges)){
      if(!Object.hasOwn(values,k))continue;
      const v=values[k],[min,max]=ranges[k];
      if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw new RangeError(k);
      next[k]=v;
     }
     engineInputAdapter.clear();
     for(const k of Object.keys(ranges))if(k==='cameraSensitivity')cameraSensitivity=next[k];else engineInputAdapter.inertia[k]=next[k];
     return get();
    }
   })});
  }
 }catch(error){console.warn('Controller research unavailable',error);}
}

mountGameScrollGuard(view);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hdrObserver=false; // Physical/HDR research remains in history; normal Play uses the lightweight model.
const hdrDiagnostics={};
// Retain the neutral legacy diffuse-light approximation: the sky-derived
// ambient trial (c16009a, 2026-12-13) made daytime objects excessively blue
// on device. Do not apply raw relative sky radiance as display illumination.
const environment=createWorldEnvironment({physicalLighting:false,skyFusionFrame:await prepareFusionFrame()}),actors=createActorGeometry(createMeshGeometry);
const universeSettings=restoreUniverseSettings(UNIVERSE_DEFAULTS);
environment.setUniverseSettings(universeSettings);
const sim=createForestSimulation(),npcManager=sim.npcManager;
let core=sim.core,activeWorld='forest',flightAltitude=0,wallFade=1,cafeWallFade=1,renderMode='B',mapVisible=false;
const MAP_ORIGINS={matsudo:{latitude:35.78444,longitude:139.90061},free:{latitude:35.7088,longitude:139.7744}};

let mapMotion=null,pendingMapRestore=null;
function mapCoverage(){return ['A','B'].filter(s=>visible(s)).map(s=>slots[s]?.view.getMapCoverage()).find(Boolean)??null;}
function resetMapMotion(){
 if(activeWorld==='forest'){mapMotion=null;return;}
 const coordinates=createMapCoordinateFrame(MAP_ORIGINS[activeWorld]);
 const {x,z}=core.getState();
 const constraint=createCoverageConstraint(coordinates,p=>mapCoverage()?.(p)??false,()=>mapMotion.snapshot());
 mapMotion=createMapMotion(coordinates,{x,z,height:flightAltitude},constraint);
}
const game=new Proxy({},{get:(_,key)=>core.getState()[key]});
let screenConfigs={A:{map:'old',engine:'A'},B:{map:'new',engine:'A'}};
const listeners=new Set(),status={};
function publishRuntimeStatus(id,value){status[id]=String(value);for(const fn of listeners)fn({type:'status',id,value:status[id]});}
function publishGameState(){for(const fn of listeners)fn({type:'state'});}
const defaults={worldId:'forest',renderMode:'B',screens:{A:{map:'old',engine:'A'},B:{map:'new',engine:'A'}},mapVisible:false,npcCount:1,npcRenderLimit:65,npcRenderDistance:70};
function persistSettings(){if(!sceneProvider)savePlaySettings(api.getState());}
function releaseEngineInput(){inputManager.clear();}
let houseLevel=0,characterY=0,cafeInside=false;
const cameraRig=new FollowCameraRig({yaw:0,pitch:35*Math.PI/180,horizontalDistance:12,targetY:1.65,minPitch:-70*Math.PI/180,maxPitch:80*Math.PI/180,yawSpeed:1.5,pitchSpeed:1.08,followRate:5.1});
publishRuntimeStatus('camera-status','📷 Engine Camera接続OK：右スワイプ・2指ピンチズーム・屋内外の追従');
function cameraDirection(){return cameraRig.snapshot().yaw;}


const insideHouse=(x,z)=>x>-2.25&&x<11.25&&z>-9.25&&z<.3;
const insideCafe=(x,z)=>x>CAFE_X-6.82&&x<CAFE_X+6.82&&z>CAFE_Z-4.82&&z<CAFE_Z+4.82;
const onStairs=(x,z)=>x>8.25&&x<10.65&&z>-8.25&&z<-.6;
const stairHeight=z=>Math.max(0,Math.min(HOUSE_UPPER_FLOOR_Y,(-z-.6)/7.65*HOUSE_UPPER_FLOOR_Y));
function update(dt,commands){
 const before=core.getState(),wasStair=activeWorld==='forest'&&onStairs(before.x,before.z);
 // Camera movement is derived from pixel deltas, not how long the finger is held.
 const drag=engineInputAdapter?.takeCameraDrag()??{x:0,y:0};
 cameraRig.state.applyInput(drag.x,drag.y,cameraSensitivity);
 // Left-stick displacement defines speed; heading is relative to the free camera.
 const stickX=commands.moveX,stickY=commands.moveY,{yaw,pitch}=cameraRig.snapshot();
 // The control vector follows camera pitch; map motion owns spatial movement.
 const flying=activeWorld!=='forest';
 const forward=stickY*(flying?Math.cos(pitch):1);
 const worldX=stickX*Math.cos(yaw)+forward*Math.sin(yaw);
 const worldZ=-stickX*Math.sin(yaw)+forward*Math.cos(yaw);
 if(Math.hypot(stickX,stickY)>.08){
  const targetAngle=Math.atan2(-worldX,-worldZ);
  const diff=Math.atan2(Math.sin(targetAngle-game.angle),Math.cos(targetAngle-game.angle));
  const turn=clamp(diff,-.14*dt,.14*dt);
  if(Math.abs(turn)>1e-5)core.rotate({direction:turn/.14,phase:'down'});
  core.rotate({direction:0,phase:'hold'});
 }
 // Undo Core's actor-relative basis so travel stays camera-relative while turning.
 const facing=core.getState().angle,co=Math.cos(facing),si=Math.sin(facing);
 if(mapMotion){
  if(pendingMapRestore&&mapCoverage()){
   const coordinates=createMapCoordinateFrame(MAP_ORIGINS[activeWorld]);
   const p=pendingMapRestore;pendingMapRestore=null;
   if(Number.isFinite(p.x)&&Number.isFinite(p.z)&&mapCoverage()(coordinates.osmAt(p.x,p.z))){core.teleport(p.x,p.z);resetMapMotion();}
  }
  const speed=150/3.6/60*dt,horizontal=Math.hypot(worldX,worldZ)>.06;
  const next=mapMotion.move({east:horizontal?worldX*speed:0,south:horizontal?worldZ*speed:0,up:Math.sin(pitch)*stickY*speed});
  core.teleport(next.x,next.z);flightAltitude=next.height;
 }else core.update(dt,{x:worldX*co-worldZ*si,y:worldX*si+worldZ*co});
 const now=core.getState(),isStair=activeWorld==='forest'&&onStairs(now.x,now.z);
 if(activeWorld!=='forest'){
  characterY=0;houseLevel=0;cafeInside=false;
  cameraRig.update(commands,dt/60,{horizontalDistance:12*(engineInputAdapter?.zoomFactor??1),targetY:flightAltitude+1.65});
  return;
 }
 if(isStair){characterY=stairHeight(now.z);houseLevel=characterY>HOUSE_UPPER_FLOOR_Y/2?2:1;}
 else if(wasStair&&insideHouse(now.x,now.z)){houseLevel=characterY>HOUSE_UPPER_FLOOR_Y/2?2:1;characterY=houseLevel===2?HOUSE_UPPER_FLOOR_Y:0;}
 else if(!insideHouse(now.x,now.z)){houseLevel=0;characterY=0;}
 else {if(houseLevel===0)houseLevel=1;characterY=houseLevel===2?HOUSE_UPPER_FLOOR_Y:0;}
 cafeInside=insideCafe(now.x,now.z);
 const indoor=houseLevel!==0||cafeInside;
 // Legacy input commands use old frame units; Engine camera uses real seconds.
 cameraRig.update(commands,dt/60,{
   horizontalDistance:(indoor?5.5:12)*(engineInputAdapter?.zoomFactor??1),
   targetY:indoor?characterY+1.35:1.65
 });
 npcManager.update(dt/60,{...cameraRig.getPose({x:now.x,z:now.z},0),playerX:now.x,playerZ:now.z});
 wallFade+=(wallTarget()-wallFade)*Math.min(1,.16*dt);
 cafeWallFade+=(cafeWallTarget()-cafeWallFade)*Math.min(1,.16*dt);
 if(Math.abs(cafeWallFade-cafeWallTarget())<.005)cafeWallFade=cafeWallTarget();
 if(Math.abs(wallFade-wallTarget())<.005)wallFade=wallTarget();
}
function resetHouse(){releaseEngineInput();cameraRig.reset();wallFade=1;cafeWallFade=1;houseLevel=0;cafeInside=false;characterY=0;}


function hiddenPart(name){if(cafeInside&&name==='cafe-roof')return true;if(!houseLevel)return false;if(['roof','chimney'].includes(name))return true;return houseLevel===1&&['interior-upper-floor','interior-bedroom','interior-bedroom-rug'].includes(name);}

function wallTarget(){if(!houseLevel)return 1;return Math.cos(cameraDirection())>0.025?0:1;}
function cafeWallTarget(){if(!cafeInside)return 1;return Math.cos(cameraDirection())>0.025?0:1;}
function wallOpacity(name){if(name==='front-wall')return wallFade;if(['cafe-front-wall','cafe-front-glass','cafe-front-trim','cafe-sign'].includes(name))return cafeWallFade;return 1;}

function resetGameForTest(){
 if(sceneProvider)return;
 core.reset();resetHouse();engineInputAdapter.resetZoom();flightAltitude=activeWorld==='forest'?0:20;
 if(activeWorld!=='forest'){cameraRig.state.pitch=0;cameraRig.state.yaw=Math.PI/2;cameraRig.targetY=flightAltitude+1.65;}
 resetMapMotion();
 npcManager.setPopulation(1);npcManager.maxDrawn=65;npcManager.maxDrawDistance=70;
 mapVisible=false;view.setMapVisible(false);renderMode='B';screenConfigs=structuredClone(defaults.screens);sync();persistSettings();publishRuntimeStatus('collision-status','衝突判定：待機中');publishGameState();
}
const registryLogs=[],wikiRecords=new Map();
function refreshLogoLogs(){
 const lines=registryLogs.map(record=>typeof record==='string'?record:record.text);
 publishRuntimeStatus('map-debug-log',lines.slice(-12).join('\n'));
 publishRuntimeStatus('map-debug-full-log',lines.join('\n'));
}
function appendLogoLog(record){
 registryLogs.push(record);
 // Preserve every actual Wikidata communication record for this page session.
 if(registryLogs.length>512){
  const index=registryLogs.findIndex(item=>typeof item==='string');
  if(index>=0)registryLogs.splice(index,1);
 }
 refreshLogoLogs();
}
window.addEventListener('komorebi:wikidata-logo',({detail:event})=>{
 const {id,stage,state,detail}=event||{};
 if(!/^Q[1-9]\d*$/.test(id))return;
 if(stage==='skip'){appendLogoLog('Wikidata スキップ: '+id+' / '+detail);return;}
 if(stage==='wikidata'&&state==='loading'){
  if(wikiRecords.has(id))return;
  const record={text:'🛜 Wikidata: '+id+' / 取得中'};
  wikiRecords.set(id,record);appendLogoLog(record);return;
 }
 const record=wikiRecords.get(id);if(!record)return;
 if(stage==='commons'&&state==='success')record.text='🛜 Wikidata: '+id+' / 取得成功 / '+detail;
 else if(stage==='error'&&state==='failed')record.text='🛜 Wikidata: '+id+' / 取得失敗 / '+detail;
 else return;
 refreshLogoLogs();
});
const slots={A:null,B:null};
let shadowsEnabled=true,mapRadiusM=900;
const radiusInput=$('map-radius');
function applyMapRadius(commit){
 const value=Number(radiusInput.value);
 $('map-radius-value').textContent=value+'m';
 if(commit)mapRadiusM=value;
 for(const slot of Object.values(slots))slot?.view.setMapRadius(value,{commit});
 if(commit)gameLog.write('地図描画範囲: '+value+'m');
}
if(radiusInput){
 let dragging=false;
 radiusInput.addEventListener('pointerdown',()=>{dragging=true;});
 radiusInput.addEventListener('input',()=>applyMapRadius(false));
 radiusInput.addEventListener('change',()=>{if(!dragging)applyMapRadius(true);});
 window.addEventListener('pointerup',()=>{if(dragging){dragging=false;applyMapRadius(true);}});
 window.addEventListener('pointercancel',()=>{if(dragging){dragging=false;radiusInput.value=String(mapRadiusM);applyMapRadius(false);}});
 for(const [id,delta] of [['map-radius-minus',-10],['map-radius-plus',10]])$(id)?.addEventListener('click',()=>{
  radiusInput.value=String(Math.max(10,Math.min(1000,Number(radiusInput.value)+delta)));applyMapRadius(true);
 });
}
function setShadowsEnabled(enabled){
 shadowsEnabled=enabled;
 for(const slot of Object.values(slots))slot?.view.setShadowsEnabled(enabled);
 for(const [id,active] of [['shadow-on',enabled],['shadow-off',!enabled]]){
  const button=$(id);button?.classList.toggle('selected',active);button?.setAttribute('aria-pressed',String(active));
 }
 gameLog.write('影: '+(enabled?'ON':'OFF'));
}
$('shadow-on')?.addEventListener('click',()=>setShadowsEnabled(true));
$('shadow-off')?.addEventListener('click',()=>setShadowsEnabled(false));
const mvtTraceEnabled=new URLSearchParams(location.search).get('mvtTrace')==='1';
const mvtTrace=[],mvtPrevious=new WeakMap(),mvtLastEvent=new WeakMap();
let lastMvtTrace=0;
function captureMvtTrace(t){
 if(!mvtTraceEnabled||activeWorld!=='matsudo'||t-lastMvtTrace<1000)return;
 lastMvtTrace=t;
 for(const side of ['A','B']){
  const instance=slots[side]?.view;
  if(!instance||!visible(side))continue;
  const d=instance.getMvtDiagnostics?.();if(!d?.scene||!d?.fetch)continue;
  const s=d.scene,f=d.fetch,r=d.draw,prev=mvtPrevious.get(instance);
  const elapsed=prev?Math.max(.001,(t-prev.t)/1000):1;
  const n=k=>Math.round(s[k]-(prev?.s[k]??0));
  const count=status=>f.records.filter(v=>v.status===status).length;
  const wanted=s.jobs.filter(j=>j.wanted),remaining=wanted.reduce((a,j)=>a+Math.max(0,j.total-j.processed),0);
  const processed=n('processed'),fps=Math.round((r.frames-(prev?.r.frames??0))/elapsed);
  const line='MVT '+side+' '+Math.round(t)+'ms x='+game.x.toFixed(0)+' z='+game.z.toFixed(0)+' center='+[f.center?.x,f.center?.y].join('/')+
   ' fetch[q='+count('queued')+' load='+count('loading')+' ready='+count('ready')+' err='+count('error')+' outside='+count('unlisted')+']'+
   ' scene='+s.phase+' jobs='+s.jobs.length+' wanted='+wanted.length+' missing='+s.unadmitted.length+' remaining='+remaining+
   ' processed='+s.processed+' rate='+Math.round(processed/elapsed)+'/s priority='+n('priorityMs')+'ms/'+n('prioritySteps')+
   ' prep='+n('prepareMs')+'ms feature='+n('featureMs')+'ms batch='+n('batchMs')+'ms maxStep='+Math.round(s.maxStepMs)+'ms'+
   ' reconcile='+s.reconcileStarts+'/'+s.reconcileCancels+' cap='+s.capSkips+' idle='+Math.round(s.lastProgressAgoMs)+'ms'+
   ' meshes='+r.visible+'/'+r.total+' fps='+fps+' draw='+Math.round((r.ms-(prev?.r.ms??0))/Math.max(1,r.frames-(prev?.r.frames??0)))+'ms'+
   ' first='+d.firstDraw+' complete='+s.complete+' running='+s.running+(s.error?' ERROR='+s.error:'');
  const events=f.history.filter(e=>e.at>=(mvtLastEvent.get(instance)??0));
  for(const e of events)mvtTrace.push('  '+side+' '+JSON.stringify(e));
  if(events.length)mvtLastEvent.set(instance,events.at(-1).at+1);
  mvtTrace.push(line);
  mvtPrevious.set(instance,{t,s,r});
  publishRuntimeStatus('map-debug-summary',line+'\n'+JSON.stringify({jobs:s.jobs,unadmitted:s.unadmitted,fetch:f.records}));
 }
 if(mvtTrace.length>512)mvtTrace.splice(0,mvtTrace.length-512);
 publishRuntimeStatus('map-debug-log',mvtTrace.slice(-12).join('\n'));
 publishRuntimeStatus('map-debug-full-log',mvtTrace.join('\n'));
}

const frameRates=Object.fromEntries(['A','B'].map(screen=>[screen,createFrameRateMeter(createFrameRateIndicator(document.getElementById('panel-'+screen.toLowerCase())).setFps)]));
const visible=s=>renderMode==='compare'||renderMode===s;
// Generic game controls for an optional external scene and game-state restoration.
let sceneProvider=null,returnMode=null,suspended=false,extension=null,mapDeferred=false;
function syncInput(){if(document.hidden||sceneProvider||suspended)inputManager.pause();else inputManager.resume();}
function setMode(mode){renderMode=mode;sync();publishGameState();}
function setSceneProvider(provider){
 if(provider){if(sceneProvider)return;returnMode=renderMode;sceneProvider=provider;view.setRenderMode('compare');view.setMapVisible(false);for(const side of ['A','B'])frameRates[side].reset();}
 else{if(!sceneProvider)return;sceneProvider=null;const mode=returnMode;returnMode=null;view.setMapVisible(mapVisible);setMode(mode);}
 syncInput();
}
function releaseMapForNavigation(){for(const side of ['A','B'])drop(side);}
function captureGameState(){const camera=cameraRig.snapshot();return {worldId:activeWorld,renderMode:returnMode??renderMode,screens:structuredClone(screenConfigs),mapVisible,x:game.x,z:game.z,altitude:flightAltitude,yaw:camera.yaw,pitch:camera.pitch,zoom:engineInputAdapter.zoomFactor};}
function restoreGameState(g,restored){
 setWorld(g.worldId,{restored:{...restored,renderMode:g.screen,screens:g.screens,mapVisible:g.mapVisible}});
 if(activeWorld==='forest')core.teleport(g.x,g.z);else pendingMapRestore={x:g.x,z:g.z};flightAltitude=clamp(g.altitude,0,500);resetMapMotion();
 cameraRig.state.yaw=g.yaw;cameraRig.state.pitch=clamp(g.pitch,-70*Math.PI/180,80*Math.PI/180);engineInputAdapter.zoomFactor=g.zoom;cameraRig.targetY=flightAltitude+1.65;
}
function drop(s){slots[s]?.view.dispose();slots[s]=null;frameRates[s].reset();publishRuntimeStatus('physical-status-'+s,'画面 '+s+'：未起動');publishRuntimeStatus('hdr-status-'+s,'HDR '+s+'：未起動');}
function sync(){
 if(sceneProvider||mapDeferred)return;
 view.setRenderMode(renderMode);
 for(const s of ['A','B']){
  if(!visible(s)){frameRates[s].reset();continue;}
  const config=screenConfigs[s];
  const key=[activeWorld,config.engine].join(':');
  if(slots[s]?.key===key)continue;
  drop(s);const canvas=view.replaceCanvas(s);
  const instance=createWorldView({canvas,environment,shadowsEnabled,mvtRadiusM:mapRadiusM,legacyFog:false,mvtDiagnostics:mvtTraceEnabled,onStatus:message=>{if(slots[s]?.view===instance){publishRuntimeStatus('map-source-status',s+' '+message);mapLog(s,message);if(message.startsWith('Registry ')||message.startsWith('Wikidata スキップ:'))appendLogoLog(s+' '+message);}}});
  publishRuntimeStatus('physical-status-'+s,'画面 '+s+'：軽量RGB照明');publishRuntimeStatus('hdr-status-'+s,hdrObserver?'HDR '+s+'：準備中':'HDR '+s+'：無効');
  slots[s]={key,view:instance};
  instance.load(activeWorld==='forest'?{kind:'forest',backend:config.engine}:{backend:config.engine,origin:MAP_ORIGINS[activeWorld]}).then(()=>{if(slots[s]?.view===instance){extension?.mapLoaded(slots[s]);publishRuntimeStatus('renderer-status',s+' 描画準備完了');}}).catch(error=>{if(slots[s]?.view===instance){publishRuntimeStatus('renderer-status',s+' 読み込み失敗: '+error.message);drop(s);}});
 }
}
function setWorld(name,{restored=null}={}){
 if(sceneProvider)return false;
 if(!['forest','matsudo','free'].includes(name))return false;
 for(const s of ['A','B'])drop(s);
 activeWorld=name;pendingMapRestore=null;
 if(name==='forest'){core=sim.core;core.reset();}else{
  const ground=new GroundBounds({centerX:0,centerZ:0,width:2000,depth:2000});
  core=new CharacterMotionCore2D({ground,collision:new CollisionWorld2D({obstacles:[],characterRadius:.30,maxStep:.12}),initialState:{x:-42,z:28,angle:-Math.PI/2,spin:0},tapRadians:.14,spinRadiansPerFrame:.025,moveUnitsPerFrame:.095,deadzone:.06});
 }
 resetHouse();engineInputAdapter.resetZoom();flightAltitude=name==='forest'?0:20;
 if(name!=='forest'){cameraRig.state.pitch=0;cameraRig.state.yaw=Math.PI/2;cameraRig.targetY=flightAltitude+1.65;}
 resetMapMotion();
 npcManager.setPopulation(restored?.npcCount??1);renderMode=restored?.renderMode??'B';mapVisible=restored?.mapVisible??false;
 if(restored){screenConfigs=restored.screens;npcManager.maxDrawn=restored.npcRenderLimit;npcManager.maxDrawDistance=restored.npcRenderDistance;}
 view.setMapVisible(mapVisible);sync();if(mapVisible)paintDebugMap();if(!restored)persistSettings();publishGameState();
 return true;
}
// The 2D map is independent of GPU readiness and errors, like the upstream UI.
function paintDebugMap(){
 if(!mapVisible)return;
 for(const screen of ['A','B']){
  if(!visible(screen))continue;
  try{
   view.paintMap({screen,worldId:activeWorld,playerX:game.x,playerZ:game.z,
    agents:activeWorld==='forest'?npcManager.agents:[],cafeX:CAFE_X,cafeZ:CAFE_Z,
    features:activeWorld==='forest'?null:(slots[screen]?.view.getMapFeatures()??null),mapSpan:2000,followPlayer:activeWorld==='matsudo'});
  }catch(error){publishRuntimeStatus('map-source-status','マップ表示失敗 '+screen+': '+error.message);console.error(error);}
 }
}
function setMiniMapVisible(value){
 mapVisible=Boolean(value);view.setMapVisible(mapVisible);
 if(mapVisible)paintDebugMap();
 persistSettings();publishGameState();
}
const spots={front:[0,4.5],tree:[-8.4,-5],side:[-2.9,2],cafe:[CAFE_X,CAFE_Z+10.5],west:[-49.2,5],east:[49.2,6],north:[-8,-49.2],south:[0,49.2]};
const api={getState:()=>({worldId:activeWorld,npcCount:npcManager.agents.length,npcRenderLimit:npcManager.maxDrawn,npcRenderDistance:npcManager.maxDrawDistance,renderMode,screens:screenConfigs,mapVisible,labelDebugVisible:false,status}),subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},setWorld,reset(){resetGameForTest();},setRenderMode(mode){if(sceneProvider)return;if(['A','B','compare'].includes(mode)){renderMode=mode;sync();persistSettings();publishGameState();}},setScreenConfig({screen,setting,value}){if(sceneProvider)return;if(!['A','B'].includes(screen)||!['map','engine'].includes(setting)||!(setting==='map'?['old','new']:['A','B']).includes(value))return;screenConfigs[screen]={...screenConfigs[screen],[setting]:value};sync();persistSettings();publishGameState();},setNpcCount(n){if(activeWorld==='forest'){npcManager.setPopulation(n);persistSettings();publishGameState();}},setNpcRenderLimit(n){npcManager.maxDrawn=clamp(Number(n),1,1000);persistSettings();publishGameState();},setNpcRenderDistance(n){npcManager.maxDrawDistance=clamp(Number(n),5,150);persistSettings();publishGameState();},setMapVisible:setMiniMapVisible,setLabelDebugVisible(){},teleport(name){const p=spots[name];if(activeWorld==='forest'&&p&&!sim.collisionSystem.collides(...p)){core.teleport(...p);resetHouse();}}};
mountRuntimeStatusPanel(document.querySelector('.runtime-status'),api);
mountTestControlsPanel(document.querySelector('#test-ops-panel'),api);
let solarTabs=null;
mountEnginePanel(document,{mountAtmosphere:(doc,panel,clock)=>(solarTabs=mountAtmosphereTabs(doc,panel,clock,{mountSkyPreview:mountSkyGlobePreview,initialTab:3,getSolarLive:()=>{const s=visible('B')?'B':'A';return slots[s]?.view.getSolarDisplay?.()??null;},universe:{initial:universeSettings,onChange:settings=>{environment.setUniverseSettings(settings);saveUniverseSettings(settings);}}})),onChange:minutes=>environment.setMinutes(minutes)});
mountLocalStorageManager(document);
mountDefaultPanelLayoutEditor(document);
for(const id of ['logo-cache-diagnostic','async-logo-log-panel','label-debug-toggle'])$(id)?.setAttribute('hidden','');
publishRuntimeStatus('launch-diagnostic','Play / World / Engine 接続');
publishRuntimeStatus('input-status','左側で移動・右側スワイプで視点変更');
const item=(id,geometry,position,yaw=0)=>({id,geometry,position,yaw,opacity:1,visible:true});
let last=0,lastMap=0,lastPosition=0,lastSolar=0;
let firstFrameLogged=false;
function frame(t){
 if(!firstFrameLogged){firstFrameLogged=true;globalThis.komorebiRuntimeTrace?.('first-frame');}
 const dt=last?Math.min(2,(t-last)/16.67):1;last=t;
 try{
 if(sceneProvider){
  if(t-lastSolar>=250){lastSolar=t;solarTabs?.updateSolar();}
 extension?.frame();
  // External scene owns its drawing and lifetime; no normal map view is created.
 }else{
 if(!document.hidden&&!suspended)update(dt,inputManager.poll());
 const camera={...cameraRig.getPose({x:game.x,z:game.z},0),fovDegrees:45};
 const objects=activeWorld==='forest'?[item('avatar',actors.avatar,[game.x,characterY,game.z],game.angle),...(npcManager.primaryDrawn?[item('hamster',actors.hamster,[sim.hamsterNpc.drawX,0,sim.hamsterNpc.drawZ],sim.hamsterNpc.drawYaw)]:[]),...npcManager.drawCandidates.map(a=>item('npc:'+a.id,actors.hamsterLite,[a.drawX,0,a.drawZ],a.drawYaw))]:[item('ghost-helicopter',actors['ghost-helicopter'],[game.x,flightAltitude,game.z],game.angle)];
 for(const s of ['A','B'])if(visible(s)&&slots[s]){
  if(slots[s].view.render(camera,{focus:{x:game.x,y:flightAltitude,z:game.z},flightAltitude,protectedSphere:activeWorld==='forest'?null:{center:[camera.target[0],flightAltitude+1.65,camera.target[2]],radius:2.5,clearance:.5},objects,forestVisibility:name=>({opacity:wallOpacity(name),visible:!hiddenPart(name)})}))frameRates[s].frame(t);else frameRates[s].reset();
 }
 extension?.frame();
 }
 if(t-lastPosition>=200){lastPosition=t;publishRuntimeStatus('pos', 'X '+game.x.toFixed(1)+' / Z '+game.z.toFixed(1)+(activeWorld==='forest'?'':' / 高度 '+flightAltitude.toFixed(1)+'m'));}
 }catch(error){publishRuntimeStatus('renderer-status','描画失敗: '+error.message);console.error(error);}
 try{captureMvtTrace(t);}catch(error){console.warn('MVT trace',error);}
 if(!sceneProvider&&mapVisible&&t-lastMap>=200){lastMap=t;paintDebugMap();}
 requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden||sceneProvider||suspended)inputManager.pause();else inputManager.resume();last=0;for(const meter of Object.values(frameRates))meter.reset();});
window.addEventListener('blur',()=>inputManager.pause());window.addEventListener('focus',()=>{if(!document.hidden&&!sceneProvider&&!suspended)inputManager.resume();});
const restored=restorePlaySettings(defaults);


// Optional attachment supplies startup information, never starts the game.
try{
 extension=mountBuilderConnection({view,slots,visible,createMeshGeometry,engineInputAdapter,publishRuntimeStatus,captureGameState,setMode,setSceneProvider,releaseMapForNavigation,onSceneFrame:(side,now)=>frameRates[side]?.frame(now),setReturnMode:mode=>{returnMode=mode;},setSuspended:value=>{suspended=value;syncInput();}});
}catch(error){console.warn('Optional connection unavailable',error);}
function startGame(resume=null){
 globalThis.komorebiRuntimeTrace?.('game-start');
 if(resume){
  mapDeferred=true;restoreGameState(resume,restored);
  try{extension?.restoreStartup();}finally{mapDeferred=false;suspended=false;syncInput();if(!sceneProvider)sync();}
 }
 else{suspended=false;setWorld(restored.worldId,{restored});syncInput();}
 globalThis.komorebiRuntimeTrace?.('game-scheduled');
 requestAnimationFrame(frame);
}
const warp=createMapWarp({getOrigin:()=>MAP_ORIGINS[activeWorld],getViews:()=>Object.fromEntries(Object.entries(slots).map(([side,slot])=>[side,slot?.view])),getCoverage:()=>mapCoverage(),applyPosition:(x,z)=>{core.teleport(x,z);pendingMapRestore=null;releaseEngineInput();resetMapMotion();},onReset:(side,phase)=>gameLog.write(side+' 地図リセット'+(phase==='start'?'開始':'呼出完了'))});
mountStationSearch(stationInput,station=>{
 finishWarpLog();
 const id=++warpSequence;
 gameLog.write('ワープ要求 #'+id+' '+station.name+' ('+station.lat+', '+station.lon+')');
 if(sceneProvider||suspended){gameLog.write('ワープ不可: '+(sceneProvider?'外部シーン表示中':'ゲーム停止中'),'error');return;}
 try{
  if(activeWorld==='forest')setWorld('matsudo');
  const pending=new Set(['A','B'].filter(side=>visible(side)&&slots[side]));
  warpLog={id,pending,reported:new Set(),timer:setTimeout(()=>{
   if(warpLog?.id===id)gameLog.write('ワープ #'+id+' 初回描画未完了 (15秒): '+[...warpLog.pending].join(', '),'warn');
  },15000)};
  const {x,z}=warp(station);
  const actual=core.getState();
  gameLog.write('座標変更: 目標 '+x.toFixed(1)+', '+z.toFixed(1)+' / 実際 '+actual.x.toFixed(1)+', '+actual.z.toFixed(1));
  if(Math.hypot(actual.x-x,actual.z-z)>1)gameLog.write('ワープ座標が目標と不一致','error');
  if(!pending.size){gameLog.write('描画対象の画面がありません','warn');finishWarpLog();}
 }catch(error){finishWarpLog();gameLog.write('ワープ失敗: '+(error.stack||error),'error');}
},message=>gameLog.write(message));
let preparation=null;
try{preparation=extension?.prepareStartup()??null;}catch(error){console.warn('Optional startup preparation failed',error);}
if(preparation){
 suspended=true;syncInput();
 void Promise.resolve(preparation).then(startGame,error=>{console.warn('Optional startup preparation failed',error);startGame();});
}else startGame();

