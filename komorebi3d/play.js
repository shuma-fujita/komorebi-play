import {startVisibilityCapture,stopVisibilityCapture} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@893e0261db83a2378130bd34eced61fabf0a1a39/komorebi3d/performance-diagnostics.js';
import {createFrameRateMeter} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@5786e46b7d544fbfe42b3d88ba405d84e97ccac3/engine/graphics/renderer/FrameRateMeter.js';
import {createFrameRateIndicator} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@893e0261db83a2378130bd34eced61fabf0a1a39/komorebi3d/frame-rate-indicator.js';

import {InputManager} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@5786e46b7d544fbfe42b3d88ba405d84e97ccac3/engine/controller/input/InputManager.js';
import {FollowCameraRig} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@5786e46b7d544fbfe42b3d88ba405d84e97ccac3/engine/graphics/camera/FollowCameraRig.js';
import {GroundBounds} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@5786e46b7d544fbfe42b3d88ba405d84e97ccac3/engine/world/collision/GroundBounds.js';
import {CollisionWorld2D} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@5786e46b7d544fbfe42b3d88ba405d84e97ccac3/engine/world/collision/CollisionWorld2D.js';
import {CharacterMotionCore2D} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@5786e46b7d544fbfe42b3d88ba405d84e97ccac3/engine/world/core/CharacterMotionCore2D.js';
import {createMeshGeometry} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@5786e46b7d544fbfe42b3d88ba405d84e97ccac3/engine/graphics/renderer/MeshRenderSnapshot.js';
import {createWorldView} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@893e0261db83a2378130bd34eced61fabf0a1a39/komorebi3d/world-view.js';
import {createWorldEnvironment} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@893e0261db83a2378130bd34eced61fabf0a1a39/komorebi3d/world-environment.js';
import {createMapCoordinates} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@893e0261db83a2378130bd34eced61fabf0a1a39/komorebi3d/maps/map-coordinates.js?v=wgs84-grid-20261210';
import {createMapMotion} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@893e0261db83a2378130bd34eced61fabf0a1a39/komorebi3d/maps/map-motion.js';
import {createForestSimulation,CAFE_X,CAFE_Z,HOUSE_UPPER_FLOOR_Y} from './forest-simulation.js?v=camera-near-v1';
import {createActorGeometry} from './actor-geometry.js';
import {InvisibleTouchAdapter,mountGameScrollGuard} from './play-touch.js?v=camera-near-v1';
import {createGameView,mountRuntimeStatusPanel,mountTestControlsPanel} from './dev-panel-components.js';
import {mountLocalStorageManager} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@893e0261db83a2378130bd34eced61fabf0a1a39/komorebi3d/local-storage-panel.js';
import {mountDefaultPanelLayoutEditor} from './dev-panel-layout.js';
import {mountEnginePanel} from './engine-panel.js';
import {mountAtmosphereTabs} from './atmosphere-panel.js?v=camera-near-v1';
import {mountSkyGlobePreview,prepareFusionFrame} from './atmosphere-preview.js?v=camera-near-v1';
import {UNIVERSE_DEFAULTS} from './universe-panel.js?v=moon-default-v2';
import {restoreUniverseSettings,saveUniverseSettings} from './universe-settings.js';
import {restorePlaySettings,savePlaySettings} from './play-settings.js';
import {mountBuilderConnection} from './builder-connection.js?v=camera-near-v1';
window.__komorebiModuleStarted=true;
const visibilityBench=new URLSearchParams(location.search).get('visibilityBench')==='1';
const visibilityTrial=visibilityBench||new URLSearchParams(location.search).get('visibility')==='ab';
// Dedicated benchmark storage only; never overwrite normal Play settings.
const benchKey='komorebi-visibility-bench-v3';
const benchPlan=[{scene:'street',height:5,minutes:720,moving:false},{scene:'overhead',height:100,minutes:720,moving:false},{scene:'evening',height:8,minutes:1020,moving:false},{scene:'moving',height:20,minutes:720,moving:true}].flatMap(p=>['A','B'].map(screen=>({...p,screen})));
function readBench(){try{const v=JSON.parse(localStorage.getItem(benchKey));if(v?.version===3&&Array.isArray(v.results)&&v.results.length<=benchPlan.length&&v.results.every((r,i)=>r.scene===benchPlan[i].scene&&r.screen===benchPlan[i].screen&&Array.isArray(r.groups)))return v;}catch{}return {version:3,results:[],running:false};}
let benchSaved=visibilityBench?readBench():null;
const benchNext=()=>benchPlan[benchSaved?.results.length??0]??benchPlan.at(-1);
const autoResume=visibilityBench&&new URLSearchParams(location.search).get('resume')==='1'&&benchSaved.running&&benchSaved.results.length<benchPlan.length;
function saveBench(v){localStorage.setItem(benchKey,JSON.stringify(v));benchSaved=v;}

const trialScreens=()=>({A:{map:'new',engine:'A'},B:{map:'new',engine:'A'}});
const $=id=>document.getElementById(id);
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
function persistSettings(){if(!sceneProvider&&!visibilityTrial)savePlaySettings(api.getState());}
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
 if(activeWorld!=='free'||freeOpeningView||suspended)return;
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
 if(sceneProvider)return;
 core.reset();resetHouse();engineInputAdapter.resetZoom();flightAltitude=activeWorld==='forest'?0:20;
 if(activeWorld!=='forest'){cameraRig.state.pitch=0;cameraRig.state.yaw=Math.PI/2;cameraRig.targetY=flightAltitude+1.65;}
 resetMapMotion();
 if(activeWorld==='free')applyFreeOpening();
 npcManager.setPopulation(1);npcManager.maxDrawn=65;npcManager.maxDrawDistance=70;
 mapVisible=false;view.setMapVisible(false);renderMode='B';screenConfigs=visibilityTrial?trialScreens():structuredClone(defaults.screens);sync();persistSettings();publishRuntimeStatus('collision-status','衝突判定：待機中');publishGameState();
}
const registryLogs=[];
const slots={A:null,B:null};
const frameRates=Object.fromEntries(['A','B'].map(screen=>[screen,createFrameRateMeter(createFrameRateIndicator(document.getElementById('panel-'+screen.toLowerCase())).setFps)]));
const visible=s=>renderMode==='compare'||renderMode===s;
// Generic game controls for an optional external scene and game-state restoration.
let sceneProvider=null,returnMode=null,suspended=false,extension=null;
function syncInput(){if(document.hidden||sceneProvider||suspended)inputManager.pause();else inputManager.resume();}
function setMode(mode){renderMode=mode;sync();publishGameState();}
function setSceneProvider(provider){
 if(provider){if(sceneProvider)return;returnMode=renderMode;sceneProvider=provider;setMode('compare');}
 else{if(!sceneProvider)return;sceneProvider=null;const mode=returnMode;returnMode=null;for(const slot of Object.values(slots))slot?.view.clearIsolatedScene();setMode(mode);}
 syncInput();
}
function captureGameState(){const camera=cameraRig.snapshot();return {worldId:activeWorld,renderMode:returnMode??renderMode,screens:structuredClone(screenConfigs),mapVisible,x:game.x,z:game.z,altitude:flightAltitude,yaw:camera.yaw,pitch:camera.pitch,zoom:engineInputAdapter.zoomFactor};}
function restoreGameState(g,restored){
 setWorld(g.worldId,{restored:{...restored,renderMode:g.screen,screens:g.screens,mapVisible:g.mapVisible}});
 core.teleport(clamp(g.x,-1000,1000),clamp(g.z,-1000,1000));flightAltitude=clamp(g.altitude,0,500);resetMapMotion();
 cameraRig.state.yaw=g.yaw;cameraRig.state.pitch=clamp(g.pitch,-70*Math.PI/180,80*Math.PI/180);engineInputAdapter.zoomFactor=g.zoom;cameraRig.targetY=flightAltitude+1.65;
}
function drop(s){slots[s]?.view.dispose();slots[s]=null;frameRates[s].reset();publishRuntimeStatus('physical-status-'+s,'画面 '+s+'：未起動');publishRuntimeStatus('hdr-status-'+s,'HDR '+s+'：未起動');}
function sync(){
 view.setRenderMode(renderMode);
 for(const s of ['A','B']){
  if(!visible(s)){frameRates[s].reset();continue;}
  const config=screenConfigs[s],source=activeWorld==='free'?'old':config.map;
  const visibilityMode=visibilityTrial&&s==='B'&&activeWorld!=='forest'?'fast':'legacy';
  const key=[activeWorld,source,config.engine,visibilityMode].join(':');
  if(slots[s]?.key===key)continue;
  drop(s);const canvas=view.replaceCanvas(s);
  const instance=createWorldView({canvas,environment,visibilityMode,legacyFog:false,onMapLoaded:map=>{if(slots[s]?.view===instance)setUenoOpeningView(map);},onStatus:message=>{if(slots[s]?.view===instance){publishRuntimeStatus('map-source-status',s+' '+message);if(visibilityBench&&!message.startsWith('Registry ')){slots[s].mapStatus=message;if(bench?.phase==='load'&&performance.now()-(bench.lastCheckpoint??0)>1000){bench.lastCheckpoint=performance.now();try{benchCheckpoint('地図生成中');}catch(error){endBench('保存エラー：'+error.message);}}}if(message.startsWith('Registry ')){registryLogs.push(s+' '+message);if(registryLogs.length>512)registryLogs.shift();publishRuntimeStatus('map-debug-log',registryLogs.slice(-12).join('\n'));publishRuntimeStatus('map-debug-full-log',registryLogs.join('\n'));}}}});
  publishRuntimeStatus('physical-status-'+s,'画面 '+s+'：軽量RGB照明');publishRuntimeStatus('hdr-status-'+s,hdrObserver?'HDR '+s+'：準備中':'HDR '+s+'：無効');
  slots[s]={key,view:instance,source,loadStarted:performance.now(),mapStatus:'読み込み開始',tileId:activeWorld==='free'?'-6_-4':'0_0'};
  instance.load({kind:activeWorld==='forest'?'forest':'map',source,tileId:activeWorld==='free'?'-6_-4':'0_0',backend:config.engine}).then(()=>{if(slots[s]?.view===instance){slots[s].loadedAt=performance.now();extension?.mapLoaded(slots[s]);publishRuntimeStatus('renderer-status',s+' 描画準備完了');}}).catch(error=>{if(slots[s]?.view===instance){publishRuntimeStatus('renderer-status',s+' 読み込み失敗: '+error.message);if(visibilityBench&&bench)endBench('地図読み込み失敗：'+error.message);drop(s);}});
 }
}
function setWorld(name,{restored=null}={}){
 if(sceneProvider)return false;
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
 if(restored){screenConfigs=visibilityTrial?trialScreens():restored.screens;npcManager.maxDrawn=restored.npcRenderLimit;npcManager.maxDrawDistance=restored.npcRenderDistance;}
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
const api={getState:()=>({worldId:activeWorld,npcCount:npcManager.agents.length,npcRenderLimit:npcManager.maxDrawn,npcRenderDistance:npcManager.maxDrawDistance,renderMode,screens:screenConfigs,mapVisible,labelDebugVisible:false,status}),subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},setWorld,reset(){resetGameForTest();},setRenderMode(mode){if(sceneProvider)return;if(['A','B','compare'].includes(mode)){renderMode=mode;sync();persistSettings();publishGameState();}},setScreenConfig({screen,setting,value}){if(sceneProvider||visibilityTrial)return;if(!['A','B'].includes(screen)||!['map','engine'].includes(setting)||!(setting==='map'?['old','new']:['A','B']).includes(value))return;screenConfigs[screen]={...screenConfigs[screen],[setting]:value};sync();persistSettings();publishGameState();},setNpcCount(n){if(activeWorld==='forest'){npcManager.setPopulation(n);persistSettings();publishGameState();}},setNpcRenderLimit(n){npcManager.maxDrawn=clamp(Number(n),1,1000);persistSettings();publishGameState();},setNpcRenderDistance(n){npcManager.maxDrawDistance=clamp(Number(n),5,150);persistSettings();publishGameState();},setMapVisible:setMiniMapVisible,setLabelDebugVisible(){},teleport(name){const p=spots[name];if(activeWorld==='forest'&&p&&!sim.collisionSystem.collides(...p)){core.teleport(...p);resetHouse();}}};
mountRuntimeStatusPanel(document.querySelector('.runtime-status'),api);
mountTestControlsPanel(document.querySelector('#test-ops-panel'),api);
let solarTabs=null;
mountEnginePanel(document,{mountAtmosphere:(doc,panel,clock)=>(solarTabs=mountAtmosphereTabs(doc,panel,clock,{mountSkyPreview:mountSkyGlobePreview,initialTab:3,getSolarLive:()=>{const s=visible('B')?'B':'A';return slots[s]?.view.getSolarDisplay?.()??null;},universe:{initial:universeSettings,onChange:settings=>{environment.setUniverseSettings(settings);saveUniverseSettings(settings);}}})),onChange:minutes=>environment.setMinutes(minutes)});
mountLocalStorageManager(document);
mountDefaultPanelLayoutEditor(document);
for(const id of ['logo-cache-diagnostic','async-logo-log-panel','label-debug-toggle'])$(id)?.setAttribute('hidden','');
publishRuntimeStatus('launch-diagnostic',visibilityTrial?'遮蔽比較：A 現行 / B FAST（同一地図・WebGL）':'Play / World / Engine 接続');
publishRuntimeStatus('input-status','左側で移動・右側スワイプで視点変更');
const item=(id,geometry,position,yaw=0)=>({id,geometry,position,yaw,opacity:1,visible:true});
let last=0,lastMap=0,lastPosition=0,lastSolar=0;
function frame(t){
 const dt=last?Math.min(2,(t-last)/16.67):1;last=t;
 try{
 if(sceneProvider){
  if(t-lastSolar>=250){lastSolar=t;solarTabs?.updateSolar();}
 extension?.frame();
  for(const s of ['A','B'])if(visible(s)&&slots[s]){
   const canvas=s==='A'?view.canvasA:view.canvasB;
   const scene=sceneProvider(s,canvas.clientWidth,canvas.clientHeight);
   if(scene&&slots[s].view.renderIsolatedScene(scene.camera,scene))frameRates[s].frame(t);else frameRates[s].reset();
  }
 }else{
 if(!document.hidden&&!suspended&&!visibilityBench)update(dt,inputManager.poll());
 const camera=visibilityBench?benchCamera():{...cameraRig.getPose({x:game.x,z:game.z},0),fovDegrees:45};
 const objects=activeWorld==='forest'?[item('avatar',actors.avatar,[game.x,characterY,game.z],game.angle),...(npcManager.primaryDrawn?[item('hamster',actors.hamster,[sim.hamsterNpc.drawX,0,sim.hamsterNpc.drawZ],sim.hamsterNpc.drawYaw)]:[]),...npcManager.drawCandidates.map(a=>item('npc:'+a.id,actors.hamsterLite,[a.drawX,0,a.drawZ],a.drawYaw))]:[item('ghost-helicopter',actors['ghost-helicopter'],[game.x,flightAltitude,game.z],game.angle)];
 for(const s of ['A','B'])if(visible(s)&&slots[s]){
  if(visibilityBench&&(!bench||bench.phase==='starting'||bench.phase==='load'||!slots[s].view.ready))continue;
  if(visibilityBench&&bench.phase==='initial'&&!bench.firstDrawStarted){bench.firstDrawStarted=performance.now();benchCheckpoint('FAST/通常 初回描画開始');}
  if(slots[s].view.render(camera,{focus:{x:game.x,y:flightAltitude,z:game.z},flightAltitude,protectedSphere:activeWorld==='forest'?null:{center:[camera.target[0],flightAltitude+1.65,camera.target[2]],radius:2.5,clearance:.5},objects,forestVisibility:name=>({opacity:wallOpacity(name),visible:!hiddenPart(name)})}))frameRates[s].frame(t);else frameRates[s].reset();
 }
 extension?.frame();
 }
 if(t-lastPosition>=200){lastPosition=t;publishRuntimeStatus('pos', 'X '+game.x.toFixed(1)+' / Z '+game.z.toFixed(1)+(activeWorld==='forest'?'':' / 高度 '+flightAltitude.toFixed(1)+'m'));}
 }catch(error){publishRuntimeStatus('renderer-status','描画失敗: '+error.message);console.error(error);if(visibilityBench&&bench)endBench('描画エラー：'+error.message);}
 if(mapVisible&&t-lastMap>=200){lastMap=t;paintDebugMap();}
 if(visibilityBench)try{advanceBench(t);}catch(error){console.error(error);endBench('計測エラー：'+error.message);}
 requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{if(visibilityBench&&document.hidden&&bench&&bench.phase!=='done')endBench('中断：画面を表示して再計測');if(document.hidden||sceneProvider||suspended)inputManager.pause();else inputManager.resume();last=0;for(const meter of Object.values(frameRates))meter.reset();});
window.addEventListener('blur',()=>inputManager.pause());window.addEventListener('focus',()=>{if(!document.hidden&&!sceneProvider&&!suspended)inputManager.resume();});
const stored=restorePlaySettings(defaults);
const restored=visibilityTrial?{...stored,worldId:'matsudo',renderMode:visibilityBench?benchNext().screen:'A',mapVisible:false,screens:trialScreens()}:stored;


// Optional attachment supplies startup information, never starts the game.
try{
 if(!visibilityBench)extension=mountBuilderConnection({view,slots,visible,createMeshGeometry,engineInputAdapter,publishRuntimeStatus,isMapWorld:()=>activeWorld!=='forest',captureGameState,setMode,setSceneProvider,setReturnMode:mode=>{returnMode=mode;},setSuspended:value=>{suspended=value;syncInput();}});
}catch(error){console.warn('Optional connection unavailable',error);}
// Sequential full-screen benchmark. The normal game uses its original UI.
let bench=null,benchStart,benchCopy,benchStatus,benchReport=null;
function benchCamera(){
 const p=bench?.plan[bench.index]??benchNext(),angle=p.moving?(bench?.frames??0)%60/60*Math.PI*2:Math.PI/2;
 const x=game.x,z=game.z,h=p.height;
 return {eye:[x-12*Math.sin(angle),h+4,z-12*Math.cos(angle)],target:[x,h-(p.scene==='overhead'?35:0),z],up:[0,1,0],fovDegrees:45};
}
function benchCheckpoint(stage){
 if(!bench)return;
 const p=bench.plan[bench.index],slot=slots[p.screen];
 const diagnostic={stage,scene:p.scene,screen:p.screen,elapsedMs:Math.round(performance.now()-bench.loadAt),mapStatus:slot?.mapStatus??null,loadMs:slot?.loadedAt?Math.round(slot.loadedAt-slot.loadStarted):null,firstDrawMs:bench.firstDrawMs??null,frames:bench.frames??0,at:new Date().toISOString()};
 saveBench({...benchSaved,diagnostic});
}
function benchPhase(){
 const p=bench.plan[bench.index];bench.frames=0;bench.started=0;bench.phase='load';benchStatus.textContent='準備中 '+(bench.index+1)+' / '+bench.plan.length+'　'+p.scene+' '+p.screen;
 environment.setMinutes(p.minutes);if(renderMode!==p.screen)throw Error('計測画面不一致');benchCheckpoint('地図生成待機');
}
function refreshBenchReport(){
 benchReport={version:3,diagnostic:benchSaved.diagnostic??null,complete:benchSaved.results.length===benchPlan.length,conditions:{map:'matsudo/new',backend:'WebGL',engine:'5786e46',world:'893e0261db83a2378130bd34eced61fabf0a1a39',warmFrames:45,sampleFrames:60,notes:'One condition per page; no drawing before map ready; old saved A retained; fixed camera path per frame; CPU includes submission; GPU may be unavailable'},results:benchSaved.results};
 benchCopy.disabled=!benchSaved.results.length&&!benchSaved.diagnostic;
}
function endBench(error){
 if(bench?.phase==='measure')stopVisibilityCapture();
 if(error&&bench)try{benchCheckpoint(error);}catch{}
 bench=null;benchStart.disabled=false;benchStart.textContent='計測再開';
 if(error){try{saveBench({...benchSaved,running:false});}catch{}benchStatus.textContent=error+'（保存済み '+benchSaved.results.length+'/8）';}
 else{benchStatus.textContent='計測完了 8/8';benchStart.textContent='再計測';}
 refreshBenchReport();
}
function nextPage(){
 // The navigation marker is consumed before starting the next condition.
 // A browser crash/reload therefore never creates an automatic retry loop.
 const url=new URL(location.href);url.searchParams.set('resume','1');url.searchParams.set('step',String(benchSaved.results.length));location.replace(url.href);
}
function advanceBench(t){
 if(!bench||bench.phase==='starting')return;
 const p=bench.plan[bench.index],slot=slots[p.screen];
 if(document.hidden){endBench('中断：画面を表示して再計測');return;}
 if(!slot){endBench('地図読み込み失敗');return;}
 if(bench.phase==='load'){if(!slot.view.ready){if(performance.now()-bench.loadAt>180000)endBench('地図生成タイムアウト');return;}bench.phase='initial';bench.frames=0;benchCheckpoint('地図生成完了・初回描画待機');return;}
 if(bench.phase==='initial'){bench.firstDrawMs=bench.firstDrawStarted?Math.round(performance.now()-bench.firstDrawStarted):null;bench.phase='warm';bench.frames=0;benchCheckpoint('初回描画完了');return;}
 bench.frames++;
 if(bench.phase==='warm'&&bench.frames>=45){bench.phase='measure';bench.frames=0;bench.started=t;benchCheckpoint('計測開始');startVisibilityCapture();}
 else if(bench.phase==='measure'&&bench.frames>=60){const groups=stopVisibilityCapture();bench.phase='done';if(!groups.length){endBench('描画ログを取得できませんでした');return;}const results=[...benchSaved.results,{...p,elapsedMs:t-bench.started,loadMs:slot.loadedAt?Math.round(slot.loadedAt-slot.loadStarted):null,firstDrawMs:bench.firstDrawMs,groups}];saveBench({version:3,results,running:results.length<benchPlan.length,diagnostic:{stage:'条件完了',screen:p.screen,scene:p.scene}});refreshBenchReport();if(results.length===benchPlan.length){endBench();return;}bench=null;benchStatus.textContent='保存済み '+results.length+'/8・次の画面へ';for(const screen of ['A','B'])drop(screen);nextPage();return;}
 if(bench&&bench.phase!=='load')benchStatus.textContent=(bench.phase==='warm'?'ウォームアップ ':'計測中 ')+(bench.index+1)+' / '+bench.plan.length+'　'+bench.plan[bench.index].scene+' '+bench.plan[bench.index].screen+'　'+bench.frames+'/'+(bench.phase==='warm'?45:60);
}
function mountVisibilityBench(){
 const panel=document.createElement('div');panel.style.cssText='position:fixed;inset:auto 8px max(12px,env(safe-area-inset-bottom));z-index:2147483647;background:#162f27;color:white;padding:12px;border-radius:12px;display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;font:14px system-ui;';
 benchStart=document.createElement('button');benchStart.type='button';benchStart.textContent='計測開始';benchCopy=document.createElement('button');benchCopy.type='button';benchCopy.textContent='結果をコピー';benchCopy.disabled=true;benchStatus=document.createElement('span');benchStatus.textContent='計測できます';
 for(const b of [benchStart,benchCopy]){b.style.cssText='padding:10px 14px;border:1px solid #94b9a7;border-radius:8px;font:inherit;touch-action:manipulation;pointer-events:auto;min-height:44px;cursor:pointer;';}
 const start=()=>{if(bench||benchStart.disabled)return;try{
  if(benchSaved.results.length===benchPlan.length){saveBench({version:3,results:[],running:true});nextPage();return;}
  saveBench({...benchSaved,running:true});
  benchStatus.textContent='計測開始を受け付けました';benchStart.textContent='計測中';benchStart.disabled=true;
  bench={plan:benchPlan,index:benchSaved.results.length,loadAt:performance.now(),phase:'starting'};
  requestAnimationFrame(()=>{try{if(bench?.phase==='starting')benchPhase();}catch(error){console.error(error);endBench('開始エラー：'+error.message);}});
 }catch(error){endBench('保存・開始エラー：'+error.message);}};
 benchStart.addEventListener('click',start);
 // iOS WebView may suppress synthetic click after a touch gesture. Handle
 // the real touch completion as well, with the same disabled/running guard.
 benchStart.addEventListener('touchend',event=>{if(event.cancelable)event.preventDefault();start();},{passive:false});
 benchCopy.onclick=async()=>{if(!benchReport)return;const value=JSON.stringify(benchReport);try{await navigator.clipboard.writeText(value);benchStatus.textContent='コピー済み';}catch{const box=document.createElement('textarea');box.value=value;box.readOnly=true;panel.append(box);box.select();benchStatus.textContent='選択した結果をコピーしてください';}};
 panel.append(benchStart,benchCopy,benchStatus);document.body.append(panel);
 refreshBenchReport();benchStatus.textContent='保存済み '+benchSaved.results.length+'/8'+(benchSaved.diagnostic?'・前回：'+benchSaved.diagnostic.stage:'');benchStart.textContent=benchSaved.results.length===8?'再計測':benchSaved.results.length?'計測再開':'計測開始';
 if(autoResume){const url=new URL(location.href);url.searchParams.delete('resume');history.replaceState(null,'',url.href);requestAnimationFrame(start);}
 // Block unrelated controls in this diagnostic session without changing normal panels.
 for(const el of document.querySelectorAll('button,input,select,textarea'))if(!panel.contains(el))el.disabled=true;
}
if(visibilityBench){mountVisibilityBench();window.addEventListener('error',event=>{if(bench)endBench('実行エラー：'+(event.message||'不明'));});window.addEventListener('unhandledrejection',event=>{if(bench)endBench('実行エラー：'+String(event.reason?.message??event.reason));});}
function startGame(resume=null){
 if(resume){suspended=true;syncInput();restoreGameState(resume,restored);}
 else{suspended=false;setWorld(restored.worldId,{restored});syncInput();}
 requestAnimationFrame(frame);
}
let preparation=null;
try{preparation=extension?.prepareStartup()??null;}catch(error){console.warn('Optional startup preparation failed',error);}
if(preparation){
 suspended=true;syncInput();
 void Promise.resolve(preparation).then(startGame,error=>{console.warn('Optional startup preparation failed',error);startGame();});
}else startGame();

