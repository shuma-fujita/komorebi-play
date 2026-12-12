import {createFrameRateMeter} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@601b32dfa9c0b3ed91bbbb9ea61c7062f7df4349/engine/graphics/renderer/FrameRateMeter.js';
import {createFrameRateIndicator} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@4dc1445ef8c1c8c37eeda8f2fb6bded172147c6e/komorebi3d/frame-rate-indicator.js';

import {InputManager} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@601b32dfa9c0b3ed91bbbb9ea61c7062f7df4349/engine/controller/input/InputManager.js';
import {FollowCameraRig} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@601b32dfa9c0b3ed91bbbb9ea61c7062f7df4349/engine/graphics/camera/FollowCameraRig.js';
import {GroundBounds} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@601b32dfa9c0b3ed91bbbb9ea61c7062f7df4349/engine/world/collision/GroundBounds.js';
import {CollisionWorld2D} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@601b32dfa9c0b3ed91bbbb9ea61c7062f7df4349/engine/world/collision/CollisionWorld2D.js';
import {CharacterMotionCore2D} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@601b32dfa9c0b3ed91bbbb9ea61c7062f7df4349/engine/world/core/CharacterMotionCore2D.js';
import {createMeshGeometry} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@601b32dfa9c0b3ed91bbbb9ea61c7062f7df4349/engine/graphics/renderer/MeshRenderSnapshot.js';
import {createWorldView} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@4dc1445ef8c1c8c37eeda8f2fb6bded172147c6e/komorebi3d/world-view.js';
import {createWorldEnvironment} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@4dc1445ef8c1c8c37eeda8f2fb6bded172147c6e/komorebi3d/world-environment.js';
import {createMapCoordinates} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@4dc1445ef8c1c8c37eeda8f2fb6bded172147c6e/komorebi3d/maps/map-coordinates.js?v=wgs84-grid-20261210';
import {createMapMotion} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@4dc1445ef8c1c8c37eeda8f2fb6bded172147c6e/komorebi3d/maps/map-motion.js';
import {createForestSimulation,CAFE_X,CAFE_Z,HOUSE_UPPER_FLOOR_Y} from './forest-simulation.js';
import {createActorGeometry} from './actor-geometry.js';
import {InvisibleTouchAdapter,mountGameScrollGuard} from './play-touch.js';
import {createGameView,mountRuntimeStatusPanel,mountTestControlsPanel} from './dev-panel-components.js';
import {mountLocalStorageManager} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@4dc1445ef8c1c8c37eeda8f2fb6bded172147c6e/komorebi3d/local-storage-panel.js';
import {mountDefaultPanelLayoutEditor} from './dev-panel-layout.js';
import {mountEnginePanel} from './engine-panel.js';
import {mountAtmosphereTabs} from './atmosphere-panel.js?v=stars-only-v1';
import {UNIVERSE_DEFAULTS} from './universe-panel.js?v=stars-only-v1';
import {restoreUniverseSettings,saveUniverseSettings} from './universe-settings.js';
import {restorePlaySettings,savePlaySettings} from './play-settings.js';
import {createOptionalConnection} from './optional-connection.js?v=connection-log-v2';
import {mountBuilderToggle} from './builder-toggle.js?v=editor-visibility-v1';
import {createConnectionDiagnostics} from './connection-diagnostics.js?v=logo-diagnostics-v1';
window.__komorebiModuleStarted=true;
const $=id=>document.getElementById(id);
const view=createGameView(document.querySelector('.landscape-game'));
const engineInputAdapter=new InvisibleTouchAdapter(view.movePad,view.cameraPad),inputManager=new InputManager(engineInputAdapter);
mountGameScrollGuard(view);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const environment=createWorldEnvironment(),actors=createActorGeometry(createMeshGeometry);
const universeSettings=restoreUniverseSettings(UNIVERSE_DEFAULTS);
environment.setUniverseSettings(universeSettings);
const sim=createForestSimulation(),npcManager=sim.npcManager;
let core=sim.core,activeWorld='forest',flightAltitude=0,wallFade=1,cafeWallFade=1,renderMode='B',mapVisible=false;
let mapMotion=null;
function resetMapMotion(){
 if(activeWorld==='forest'){mapMotion=null;return;}
 const [gridX,gridY]=activeWorld==='free'?[-6,-4]:[0,0];
 const coordinates=createMapCoordinates({id:gridX+'_'+gridY,gridX,gridY,sizeM:2000});
 const {x,z}=core.getState();
 mapMotion=createMapMotion(coordinates,{x,z,height:flightAltitude},p=>({x:clamp(p.x,-1000,1000),z:clamp(p.z,-1000,1000),height:clamp(p.height,0,500)}));
}
const game=new Proxy({},{get:(_,key)=>core.getState()[key]});
let screenConfigs={A:{map:'old',engine:'A'},B:{map:'new',engine:'A'}};
const listeners=new Set(),status={};
function publishRuntimeStatus(id,value){status[id]=String(value);for(const fn of listeners)fn({type:'status',id,value:status[id]});}
function publishGameState(){for(const fn of listeners)fn({type:'state'});}
const defaults={worldId:'forest',renderMode:'B',screens:{A:{map:'old',engine:'A'},B:{map:'new',engine:'A'}},mapVisible:false,npcCount:1,npcRenderLimit:65,npcRenderDistance:70};
function persistSettings(){if(previewModeBefore===null)savePlaySettings(api.getState());}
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
 cameraRig.state.applyInput(drag.x,drag.y,.0055);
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
  const speed=.095*dt*5,horizontal=Math.hypot(worldX,worldZ)>.06;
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

let freeOpeningView=null;
function applyFreeOpening(){
 if(!freeOpeningView)return;
 core.teleport(freeOpeningView.x,freeOpeningView.z);
 flightAltitude=freeOpeningView.altitude;
 resetMapMotion();
 cameraRig.state.yaw=freeOpeningView.yaw;cameraRig.state.pitch=freeOpeningView.pitch;cameraRig.targetY=flightAltitude+1.65;
}
function setUenoOpeningView(map){
 if(activeWorld!=='free'||freeOpeningView||restoringLogin)return;
 const building=map.elements.find(e=>e.type==='way'&&String(e.id)==='175223851'&&e.geometry?.length);
 if(!building)return;
 const coordinates=createMapCoordinates(map.tile);
 const latitude=building.geometry.reduce((sum,p)=>sum+p.lat,0)/building.geometry.length;
 const longitude=building.geometry.reduce((sum,p)=>sum+p.lon,0)/building.geometry.length;
 const [x,z]=coordinates.xy({lat:latitude,lon:longitude});
 if(!Number.isFinite(x)||!Number.isFinite(z))return;
 const [targetX,targetZ]=coordinates.xy({lat:35.7088,lon:139.7744});
 freeOpeningView={x,z,altitude:200,yaw:Math.atan2(targetX-x,targetZ-z),pitch:-0.32};
 applyFreeOpening();
}
function resetGameForTest(){
 if(previewModeBefore!==null)return;
 core.reset();resetHouse();engineInputAdapter.resetZoom();flightAltitude=activeWorld==='forest'?0:20;
 if(activeWorld!=='forest'){cameraRig.state.pitch=0;cameraRig.state.yaw=Math.PI/2;cameraRig.targetY=flightAltitude+1.65;}
 resetMapMotion();
 if(activeWorld==='free')applyFreeOpening();
 npcManager.setPopulation(1);npcManager.maxDrawn=65;npcManager.maxDrawDistance=70;
 mapVisible=false;view.setMapVisible(false);renderMode='B';screenConfigs=structuredClone(defaults.screens);sync();persistSettings();publishRuntimeStatus('collision-status','衝突判定：待機中');publishGameState();
}
const registryLogs=[];
const slots={A:null,B:null};
const frameRates=Object.fromEntries(['A','B'].map(screen=>[screen,createFrameRateMeter(createFrameRateIndicator(document.getElementById('panel-'+screen.toLowerCase())).setFps)]));
const visible=s=>renderMode==='compare'||renderMode===s;
// The game owns the optional connection, not the editor implementation.
// Pages is required for Builder's generated public OAuth configuration.
// Dispatch generic object updates only to the matching loaded map.
function applySlotChange(slot,request){
 const state=slot.view.getElementState(request.type,request.id);
 if(!state)return {applied:false,reason:'対象要素が地図にありません'};
 if(!state.ready)return {applied:false,reason:'地図生成完了後に反映します'};
 const next=request.resolve(state);
 if('applied' in next)return next;
 return slot.view.updateElement({source:request.source,tileId:request.tileId,type:request.type,id:request.id,tags:next.tags,version:next.version});
}
function applyElementChange(request){
 let applied=false,reason='新2kmの再読み込み時に反映します',deferred=false;
 for(const slot of Object.values(slots)){
  if(!slot||slot.source!==request.source||slot.tileId!==request.tileId)continue;
  if(!slot.view.ready){slot.pendingChanges.set(request.type+'/'+request.id,request);deferred=true;continue;}
  const result=applySlotChange(slot,request);if(result.applied)applied=true;else reason=result.reason;
 }
 return deferred?{applied:false,reason:'地図生成完了後に反映します'}:{applied,reason};
}
const pluginUrl='https://shuma-fujita.github.io/komorebi-builder/komorebi3d/editor-plugin.js?v=oauth-resume-v1';
const diagnostics=createConnectionDiagnostics(message=>publishRuntimeStatus('builder-diagnostic',message));
let connectionError='',previewModeBefore=null,loginResume=null,restoringLogin=false;
function captureGameState(side){
 if(!['A','B'].includes(side)||!slots[side]||activeWorld==='forest')return null;
 const camera=cameraRig.snapshot();
 return {world:'play',worldId:activeWorld,screen:side,source:slots[side].source,tile:slots[side].tileId,renderMode:previewModeBefore??renderMode,screens:structuredClone(screenConfigs),mapVisible,x:game.x,z:game.z,altitude:flightAltitude,yaw:camera.yaw,pitch:camera.pitch,zoom:engineInputAdapter.zoomFactor};
}
function validLoginResume(value){
 const g=value?.game,e=value?.editor;
 return g?.world==='play'&&['matsudo','free'].includes(g.worldId)&&['A','B'].includes(g.screen)&&['A','B','compare'].includes(g.renderMode)&&['old','new'].includes(g.source)&&g.tile===(g.worldId==='free'?'-6_-4':'0_0')&&e?.mapSource===g.source&&e?.screen===g.screen&&[g.x,g.z,g.altitude,g.yaw,g.pitch,g.zoom].every(Number.isFinite)&&g.zoom>0&&['A','B'].every(side=>['old','new'].includes(g.screens?.[side]?.map)&&['A','B'].includes(g.screens?.[side]?.engine))&&(g.worldId==='free'?g.source==='old':g.screens[g.screen].map===g.source);
}
function restoreLoginFrame(){
 if(!loginResume||!optional.current)return;
 const {game:g,editor}=loginResume,slot=slots[g.screen];
 if(!slot?.view.ready||!slot.view.getMapViewState())return;
 const saved=loginResume;loginResume=null;
 try{if(slot.source!==g.source||slot.tileId!==g.tile||!optional.current.restore(g.screen,editor,g.gesture))throw Error('編集対象の復元に失敗しました');
  previewModeBefore=g.renderMode;diagnostics.phase('oauth-restore-ok');
 }catch(error){diagnostics.phase('oauth-restore-failed',error.message);publishRuntimeStatus('label-status',error.message);renderMode=g.renderMode;sync();}
 finally{restoringLogin=false;if(previewModeBefore===null&&!document.hidden)inputManager.resume();}
}
async function startup(restored){
 const params=new URLSearchParams(location.search);
 // Only a real callback with state and a result can request optional loading.
 if(params.has('state')&&(params.has('code')||params.has('error'))){
  restoringLogin=true;inputManager.pause();
  if(await optional.enable()&&validLoginResume(loginResume)){
   const g=loginResume.game;
   setWorld(g.worldId,{restored:{...restored,renderMode:g.screen,screens:g.screens,mapVisible:g.mapVisible}});
   core.teleport(clamp(g.x,-1000,1000),clamp(g.z,-1000,1000));flightAltitude=clamp(g.altitude,0,500);resetMapMotion();
   cameraRig.state.yaw=g.yaw;cameraRig.state.pitch=clamp(g.pitch,-70*Math.PI/180,80*Math.PI/180);engineInputAdapter.zoomFactor=g.zoom;cameraRig.targetY=flightAltitude+1.65;
   diagnostics.phase('oauth-restore-wait');return;
  }
  loginResume=null;restoringLogin=false;optional.disable();if(!document.hidden)inputManager.resume();
 }
 setWorld(restored.worldId,{restored});
}
function setPreviewMode(open){
 if(open){if(previewModeBefore!==null)return;previewModeBefore=renderMode;toggle.setVisible(false);inputManager.pause();renderMode='compare';sync();}
 else{if(previewModeBefore===null)return;renderMode=previewModeBefore;previewModeBefore=null;toggle.setVisible(true);for(const slot of Object.values(slots))slot?.view.clearIsolatedScene();sync();if(!document.hidden)inputManager.resume();}
 publishGameState();
}
const optional=createOptionalConnection({
 load:()=>import(pluginUrl).then(module=>{loginResume=module.oauthLoginResume??null;return module;}),
 mount:module=>module.mount({
  surface:view.surface,view,createMeshGeometry,isVisible:side=>activeWorld!=='forest'&&visible(side),
  getCameraPointerCount:()=>engineInputAdapter.cameraPointers.size,
  getViewport(side){
   const slot=slots[side],state=slot?.view.getMapViewState();
   if(!state)return null;
   return {...state,ready:true,complete:state.ready,identity:slot,canvas:side==='A'?view.canvasA:view.canvasB,revision:0};
  },
  pickBuilding:(side,x,y,width,height)=>slots[side]?.view.pickBuildingAt(x,y,width,height)??null,
  // The connected module owns editing and produces generic isolated scenes.
  captureGameState,applyElementChange,getElementState:(side,type,id)=>slots[side]?.view.getElementState(type,id),
  onEditing:open=>setPreviewMode(open),preloadLogo:id=>['A','B'].map(side=>slots[side]?.view.preloadLogo(id)??false).every(Boolean),getLogoDiagnostics:(side,key,ids)=>slots[side]?.view.getLogoDiagnostics(key,ids),getLogoResourceDiagnostics:ids=>Object.fromEntries(['A','B'].map(side=>[side,slots[side]?.view.getLogoDiagnostics('',ids)?.failed??null])),onDiagnostic:event=>diagnostics.record(event)
 }),
 onState:state=>{toggle.setState(state);publishRuntimeStatus('label-status',connectionError|| (state.busy?'Builder接続中…':state.enabled?'Builder接続済み':'Builder未接続'));},
 onPhase:phase=>diagnostics.phase(phase,phase==='import-start'?pluginUrl:''),
 onError:(error,phase)=>{connectionError='Builder接続失敗 ['+phase+']: '+(error?.name||'Error')+': '+(error?.message||String(error));diagnostics.phase('error',connectionError);publishRuntimeStatus('label-status',connectionError);console.error('Builder connection',phase,error);}
});
const toggle=mountBuilderToggle(view.surface,{onToggle:()=>{connectionError='';diagnostics.startAttempt();diagnostics.phase('hammer-tap',optional.state.enabled?'OFF':'ON');void optional.toggle();}});

function drop(s){slots[s]?.view.dispose();slots[s]=null;frameRates[s].reset();}
function sync(){
 view.setRenderMode(renderMode);
 for(const s of ['A','B']){
  if(!visible(s)){frameRates[s].reset();continue;}
  const config=screenConfigs[s],source=activeWorld==='free'?'old':config.map;
  const key=[activeWorld,source,config.engine].join(':');
  if(slots[s]?.key===key)continue;
  drop(s);const canvas=view.replaceCanvas(s);
  const instance=createWorldView({canvas,environment,onMapLoaded:map=>{if(slots[s]?.view===instance)setUenoOpeningView(map);},onStatus:message=>{if(slots[s]?.view===instance){publishRuntimeStatus('map-source-status',s+' '+message);if(message.startsWith('Registry ')){registryLogs.push(s+' '+message);if(registryLogs.length>512)registryLogs.shift();publishRuntimeStatus('map-debug-log',registryLogs.slice(-12).join('\n'));publishRuntimeStatus('map-debug-full-log',registryLogs.join('\n'));}}}});
  slots[s]={key,view:instance,source,tileId:activeWorld==='free'?'-6_-4':'0_0',pendingChanges:new Map()};
  instance.load({kind:activeWorld==='forest'?'forest':'map',source,tileId:activeWorld==='free'?'-6_-4':'0_0',backend:config.engine}).then(()=>{if(slots[s]?.view===instance){const slot=slots[s];for(const request of slot.pendingChanges.values()){try{applySlotChange(slot,request);}catch(error){console.warn('Deferred element update failed',error);}}slot.pendingChanges.clear();publishRuntimeStatus('renderer-status',s+' 描画準備完了');}}).catch(error=>{if(slots[s]?.view===instance){publishRuntimeStatus('renderer-status',s+' 読み込み失敗: '+error.message);drop(s);}});
 }
}
function setWorld(name,{restored=null}={}){
 if(previewModeBefore!==null)return false;
 if(!['forest','matsudo','free'].includes(name))return false;
 for(const s of ['A','B'])drop(s);
 activeWorld=name;freeOpeningView=null;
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
    features:activeWorld==='forest'?null:(slots[screen]?.view.getMapFeatures()??null),mapSpan:2000});
  }catch(error){publishRuntimeStatus('map-source-status','マップ表示失敗 '+screen+': '+error.message);console.error(error);}
 }
}
function setMiniMapVisible(value){
 mapVisible=Boolean(value);view.setMapVisible(mapVisible);
 if(mapVisible)paintDebugMap();
 persistSettings();publishGameState();
}
const spots={front:[0,4.5],tree:[-8.4,-5],side:[-2.9,2],cafe:[CAFE_X,CAFE_Z+10.5],west:[-49.2,5],east:[49.2,6],north:[-8,-49.2],south:[0,49.2]};
const api={getState:()=>({worldId:activeWorld,npcCount:npcManager.agents.length,npcRenderLimit:npcManager.maxDrawn,npcRenderDistance:npcManager.maxDrawDistance,renderMode,screens:screenConfigs,mapVisible,labelDebugVisible:false,status}),subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},setWorld,reset(){resetGameForTest();},setRenderMode(mode){if(previewModeBefore!==null)return;if(['A','B','compare'].includes(mode)){renderMode=mode;sync();persistSettings();publishGameState();}},setScreenConfig({screen,setting,value}){if(previewModeBefore!==null)return;if(!['A','B'].includes(screen)||!['map','engine'].includes(setting)||!(setting==='map'?['old','new']:['A','B']).includes(value))return;screenConfigs[screen]={...screenConfigs[screen],[setting]:value};sync();persistSettings();publishGameState();},setNpcCount(n){if(activeWorld==='forest'){npcManager.setPopulation(n);persistSettings();publishGameState();}},setNpcRenderLimit(n){npcManager.maxDrawn=clamp(Number(n),1,1000);persistSettings();publishGameState();},setNpcRenderDistance(n){npcManager.maxDrawDistance=clamp(Number(n),5,150);persistSettings();publishGameState();},setMapVisible:setMiniMapVisible,setLabelDebugVisible(){publishRuntimeStatus('label-status','建物ラベルはBuilder専用');},teleport(name){const p=spots[name];if(activeWorld==='forest'&&p&&!sim.collisionSystem.collides(...p)){core.teleport(...p);resetHouse();}}};
const diagnosticOutput=document.createElement('pre');diagnosticOutput.id='builder-diagnostic';diagnosticOutput.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font:11px/1.5 monospace';diagnosticOutput.textContent='Builder未接続';
document.querySelector('.runtime-status').appendChild(diagnosticOutput);
mountRuntimeStatusPanel(document.querySelector('.runtime-status'),api);
mountTestControlsPanel(document.querySelector('#test-ops-panel'),api);
mountEnginePanel(document,{mountAtmosphere:(doc,panel,clock)=>mountAtmosphereTabs(doc,panel,clock,{universe:{initial:universeSettings,onChange:settings=>{environment.setUniverseSettings(settings);saveUniverseSettings(settings);}}}),onChange:minutes=>environment.setMinutes(minutes)});
mountLocalStorageManager(document);
mountDefaultPanelLayoutEditor(document);
for(const id of ['logo-cache-diagnostic','async-logo-log-panel','label-debug-toggle'])$(id)?.setAttribute('hidden','');
publishRuntimeStatus('launch-diagnostic','Play / World / Engine 接続');
publishRuntimeStatus('label-status','建物ラベル：Builder専用');
publishRuntimeStatus('input-status','左側で移動・右側スワイプで視点変更');
const item=(id,geometry,position,yaw=0)=>({id,geometry,position,yaw,opacity:1,visible:true});
let last=0,lastMap=0,lastPosition=0;
function frame(t){
 const dt=last?Math.min(2,(t-last)/16.67):1;last=t;
 try{
 const connection=optional.current;
 if(previewModeBefore!==null){
  connection?.frame();
  for(const s of ['A','B'])if(visible(s)&&slots[s]){
   const canvas=s==='A'?view.canvasA:view.canvasB;
   const scene=connection?.getScene(s,canvas.clientWidth,canvas.clientHeight);
   if(scene&&slots[s].view.renderIsolatedScene(scene.camera,scene))frameRates[s].frame(t);else frameRates[s].reset();
  }
 }else{
 if(!document.hidden&&!restoringLogin)update(dt,inputManager.poll());
 const camera={...cameraRig.getPose({x:game.x,z:game.z},0),fovDegrees:45};
 const objects=activeWorld==='forest'?[item('avatar',actors.avatar,[game.x,characterY,game.z],game.angle),...(npcManager.primaryDrawn?[item('hamster',actors.hamster,[sim.hamsterNpc.drawX,0,sim.hamsterNpc.drawZ],sim.hamsterNpc.drawYaw)]:[]),...npcManager.drawCandidates.map(a=>item('npc:'+a.id,actors.hamsterLite,[a.drawX,0,a.drawZ],a.drawYaw))]:[item('ghost-helicopter',actors['ghost-helicopter'],[game.x,flightAltitude,game.z],game.angle)];
 for(const s of ['A','B'])if(visible(s)&&slots[s]){
  if(slots[s].view.render(camera,{focus:{x:game.x,y:flightAltitude,z:game.z},flightAltitude,protectedSphere:activeWorld==='forest'?null:{center:[camera.target[0],flightAltitude+1.65,camera.target[2]],radius:2.5,clearance:.5},objects,forestVisibility:name=>({opacity:wallOpacity(name),visible:!hiddenPart(name)})}))frameRates[s].frame(t);else frameRates[s].reset();
 }
 if(optional.current){try{optional.current.frame();restoreLoginFrame();}catch(error){publishRuntimeStatus('label-status','Builder表示失敗: '+error.message);}}
 }
 if(t-lastPosition>=200){lastPosition=t;publishRuntimeStatus('pos', 'X '+game.x.toFixed(1)+' / Z '+game.z.toFixed(1)+(activeWorld==='forest'?'':' / 高度 '+flightAltitude.toFixed(1)+'m'));}
 }catch(error){publishRuntimeStatus('renderer-status','描画失敗: '+error.message);console.error(error);}
 if(mapVisible&&t-lastMap>=200){lastMap=t;paintDebugMap();}
 requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden||previewModeBefore!==null||restoringLogin)inputManager.pause();else inputManager.resume();last=0;for(const meter of Object.values(frameRates))meter.reset();});
window.addEventListener('blur',()=>inputManager.pause());window.addEventListener('focus',()=>{if(!document.hidden&&previewModeBefore===null&&!restoringLogin)inputManager.resume();});
const restored=restorePlaySettings(defaults);void startup(restored).catch(error=>{restoringLogin=false;loginResume=null;publishRuntimeStatus('label-status','認証復帰失敗: '+error.message);setWorld(restored.worldId,{restored});if(!document.hidden)inputManager.resume();});requestAnimationFrame(frame);
