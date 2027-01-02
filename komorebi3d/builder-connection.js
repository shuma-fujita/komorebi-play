import {createOptionalConnection} from './optional-connection.js?v=connection-log-v2';
import {mountBuilderToggle} from './builder-toggle.js?v=editor-visibility-v1';
import {createConnectionDiagnostics} from './connection-diagnostics.js?v=lazy-floor-20261220';
// All Builder-specific integration belongs here; the game exposes only generic controls.
import {loadLogoRegistryCatalog} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@cabc0049e853e4f6988958fc4a8b050182fadf61/komorebi3d/maps/logo-registry-source.js?v=emission-settings-20261208';
import {worldPreview} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@cabc0049e853e4f6988958fc4a8b050182fadf61/komorebi3d/maps/editor-world-access.js';

export function mountBuilderConnection(host){
 const {view,slots,visible,createMeshGeometry,engineInputAdapter,publishRuntimeStatus}=host;
 const pending=new WeakMap();
 function pendingFor(slot){let map=pending.get(slot);if(!map){map=new Map();pending.set(slot,map);}return map;}
// The game owns the optional connection, not the editor implementation.
// Pages is required for Builder's generated public OAuth configuration.
// Dispatch generic object updates only to the matching loaded map.
function applySlotChange(slot,request){
 const state=slot.view.getElementState(request.type,request.id);
 if(!state)return {applied:false,reason:'対象要素が地図にありません'};
 if(!state.ready)return {applied:false,reason:'地図生成完了後に反映します'};
 const next=request.resolve(state);
 if('applied' in next)return next;
 return slot.view.updateElement({source:slot.source,tileId:slot.tileId,type:request.type,id:request.id,tags:next.tags,version:next.version,...(next.position?{position:next.position}:{})});
}
function applyElementChange(request){
 let applied=false,reason='新2kmの再読み込み時に反映します',deferred=false;
 for(const slot of Object.values(slots)){
  if(!slot||(request.source!=null&&slot.source!==request.source)||(request.tileId!=null&&slot.tileId!==request.tileId))continue;
  if(!slot.view.ready){pendingFor(slot).set(request.type+'/'+request.id,request);deferred=true;continue;}
  const result=applySlotChange(slot,request);if(result.applied)applied=true;else reason=result.reason;
 }
 return deferred?{applied:false,reason:'地図生成完了後に反映します'}:{applied,reason};
}
const pluginUrl='https://shuma-fujita.github.io/komorebi-builder/komorebi3d/editor-plugin-host.js?v=play-tap-route-20270102';
const diagnosticOutput=document.createElement('pre');diagnosticOutput.id='builder-diagnostic';diagnosticOutput.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font:11px/1.5 monospace';diagnosticOutput.textContent='Builder未接続';document.querySelector('.runtime-status').appendChild(diagnosticOutput);
const diagnostics=createConnectionDiagnostics(message=>publishRuntimeStatus('builder-diagnostic',message));
const tapTrace=document.createElement('div');
tapTrace.style.cssText='position:absolute;left:10px;top:76px;z-index:1001;max-width:min(340px,calc(100% - 20px));padding:7px 9px;border-radius:7px;background:rgba(7,27,25,.84);color:#d8fff3;font:11px/1.5 system-ui;white-space:pre-wrap;pointer-events:none;overflow-wrap:anywhere';
tapTrace.textContent='Play編集診断：トンカチを押してください';
view.surface.appendChild(tapTrace);
const editorVisible=side=>Boolean(visible(side)&&slots[side]?.view.getMapViewState()?.source);
let tapLast='未操作',pickDetail='',routeDetail='',sourceDetail='';
function showTapTrace(detail){
 const evt=detail.event??'unknown';
 const message=evt+' '+Object.entries(detail).filter(([key])=>key!=='event').map(([key,value])=>key+'='+String(value)).join(' ');
 if(evt==='down'){routeDetail='';pickDetail='';sourceDetail='';}
 if(evt==='tap-route')routeDetail=message;
 if(evt==='pick-debug'||evt==='tap-debug')pickDetail+=(pickDetail?'\n':'')+message;
 if(evt.startsWith('ked1-')||evt==='editing-source-error')sourceDetail=message;
 if(['down','up','building-hit','building-miss'].includes(evt))tapLast=message;
 const states=['A','B'].map(side=>{const v=slots[side]?.view.getMapViewState();return side+': '+(v?.source??'未準備')+'/'+(v?.ready?'ready':'waiting')+'/visible='+visible(side);}).join(' | ');
 tapTrace.textContent=['Play編集診断 R5：'+(optional.state.enabled?'接続済み':optional.state.busy?'接続中':'未接続'),states,tapLast,routeDetail||'route: 未受信',pickDetail||'pick: 未受信',sourceDetail].filter(Boolean).join('\n');
}
let connectionError='',loginResume=null,restoringLogin=false;
function validLoginResume(value){
 const g=value?.game,e=value?.editor;
 return g?.world==='play'&&['matsudo','free'].includes(g.worldId)&&['A','B'].includes(g.screen)&&['A','B','compare'].includes(g.renderMode)&&['old','new'].includes(g.source)&&g.tile===(g.worldId==='free'?'-6_-4':'0_0')&&e?.mapSource===g.source&&e?.screen===g.screen&&[g.x,g.z,g.altitude,g.yaw,g.pitch,g.zoom].every(Number.isFinite)&&g.zoom>0&&['A','B'].every(side=>['old','new'].includes(g.screens?.[side]?.map)&&['A','B'].includes(g.screens?.[side]?.engine))&&g.screens[g.screen].map===g.source;
}
function restoreLoginFrame(){
 if(!restoringLogin||!loginResume||!optional.current)return false;
 const {game:g,editor}=loginResume;
 globalThis.komorebiOAuthTrace?.('restore-start');
 try{
  if(!optional.current.restoreDetached?.(g.screen,editor,g.gesture))throw Error('保存済み編集情報を復元できません');
  host.setReturnMode(g.renderMode);
  globalThis.komorebiOAuthTrace?.('restore-ok');
  diagnostics.phase('oauth-restore-ok');
  return true;
 }catch(error){
  globalThis.komorebiOAuthTrace?.('restore-failed');
  diagnostics.phase('oauth-restore-failed',String(error?.message||error));
  publishRuntimeStatus('label-status','編集画面の復元に失敗しました: '+error.message);
  host.setMode(g.renderMode);
  return false;
 }finally{loginResume=null;restoringLogin=false;}
}
function prepareStartup(){
 const params=new URLSearchParams(location.search);
 if(!(params.has('state')&&(params.has('code')||params.has('error'))))return null;
 // Only an authentication callback needs asynchronous startup preparation.
 restoringLogin=true;
 globalThis.komorebiOAuthTrace?.('plugin-start');
 return (async()=>{
  try{
   if(await optional.enable()&&validLoginResume(loginResume)){
    globalThis.komorebiOAuthTrace?.('plugin-ready');
    diagnostics.phase('oauth-restore-wait');
    return loginResume.game;
   }
  }catch(error){publishRuntimeStatus('label-status','認証復帰失敗: '+error.message);}
  globalThis.komorebiOAuthTrace?.('plugin-failed');
  loginResume=null;restoringLogin=false;optional.disable();return null;
 })();
}
function setPreviewMode(open){
  toggle.setVisible(!open);
  host.setSceneProvider(open?true:null);
 }
const optional=createOptionalConnection({
 load:()=>import(pluginUrl).then(async module=>{if(restoringLogin){loginResume=module.oauthLoginResume??null;await module.osmProductionOAuthReturn;}return module;}),
 mount:module=>module.mount({
  surface:view.surface,view,createMeshGeometry,worldPreview,independentPreview:true,loadLogoRegistryCatalog,onPreviewFrame:host.onSceneFrame,onPreviewError:(side,error)=>publishRuntimeStatus('renderer-status',side+' 編集描画失敗: '+error.message),isVisible:editorVisible,
  getCameraPointerCount:()=>engineInputAdapter.cameraPointers.size,
  getViewport(side){
   const slot=slots[side],state=slot?.view.getMapViewState();
   if(!state)return null;
   return {...state,ready:true,complete:state.ready,identity:slot,canvas:side==='A'?view.canvasA:view.canvasB};
  },
  prepareEditingHit:async(side,hit,{signal}={})=>{
   const slot=slots[side],instance=slot?.view;
   if(!instance)throw Error('編集対象の地図がありません');
   const viewport=instance.getMapViewState();
   if(viewport?.source!=='mvt')return hit;
   const owner=hit.owner??hit,feature=owner.source;
   if(!owner.osmType||!owner.osmId)throw Error('編集対象の建物IDがありません');
   const hydrated=await instance.loadBuildingEditingSource(owner.osmType,owner.osmId,{signal,editingTile:hit.editingTile});
   if(signal?.aborted||slots[side]!==slot) return null;
   if(feature&&hydrated.previewTile&&hydrated.osmSource){
    feature.previewSource=hydrated.osmSource;
    feature.previewTile=hydrated.previewTile;
    feature.previewFloorTenants=hydrated.previewFloorTenants;
   }
   if(!instance.getElementState(owner.osmType,owner.osmId)?.osmSource)throw Error('編集原本を確認できません');
   return hit;
  },
  pickBuilding:(side,x,y,width,height)=>{
   const slot=slots[side],instance=slot?.view,state=instance?.getMapViewState();
   const result=instance?.pickBuildingAt(x,y,width,height)??null;
   showTapTrace({event:'tap-debug',side,x:Math.round(x),y:Math.round(y),width:Math.round(width),height:Math.round(height),source:state?.source,ready:state?.ready,features:state?.mapFeatures?.length??'unknown',camera:state?.camera?'yes':'no',hit:result?.key??'none'});
   return result;
  },
  getBuildingOccupants:(side,feature)=>slots[side]?.view.getBuildingOccupants(feature),
  getBuildingFacadeDecision:(side,feature)=>slots[side]?.view.getBuildingFacadeDecision(feature),
  // The connected module owns editing and produces generic isolated scenes.
  captureGameState:side=>{const slot=slots[side];if(!slot||!slot.view.getMapViewState()?.source)return null;return {...host.captureGameState(),world:'play',screen:side,source:slot.source,tile:slot.tileId};},applyElementChange,getElementState:(side,type,id)=>slots[side]?.view.getElementState(type,id),
  releaseMapForNavigation:()=>host.releaseMapForNavigation(),onEditing:open=>setPreviewMode(open),getLogoDiagnostics:(side,key,ids)=>slots[side]?.view.getLogoDiagnostics(key,ids),getLogoResourceDiagnostics:ids=>Object.fromEntries(['A','B'].map(side=>[side,slots[side]?.view.getLogoDiagnostics('',ids)?.failed??null])),onDiagnostic:event=>{diagnostics.record(event);showTapTrace(event)}
 }),
 onState:state=>{toggle.setState(state);showTapTrace({event:'connection-state',enabled:state.enabled,busy:state.busy});publishRuntimeStatus('label-status',connectionError|| (state.busy?'Builder接続中…':state.enabled?'Builder接続済み':'Builder未接続'));},
 onPhase:phase=>diagnostics.phase(phase,phase==='import-start'?pluginUrl:''),
 onError:(error,phase)=>{connectionError='Builder接続失敗 ['+phase+']: '+(error?.name||'Error')+': '+(error?.message||String(error));diagnostics.phase('error',connectionError);publishRuntimeStatus('label-status',connectionError);console.error('Builder connection',phase,error);}
});
publishRuntimeStatus('label-status','建物ラベル：Builder専用');
const toggle=mountBuilderToggle(view.surface,{onToggle:()=>{tapLast='トンカチ操作';pickDetail='';routeDetail='';sourceDetail='';connectionError='';diagnostics.startAttempt();diagnostics.phase('hammer-tap',optional.state.enabled?'OFF':'ON');void optional.toggle();}});

return {
 prepareStartup,restoreStartup:restoreLoginFrame,
 frame(){if(!optional.current)return;try{optional.current.frame();}catch(error){publishRuntimeStatus('label-status','Builder表示失敗: '+error.message);}},
 mapLoaded(slot){globalThis.komorebiOAuthTrace?.('map-ready');const requests=pending.get(slot);if(!requests)return;pending.delete(slot);for(const request of requests.values())try{applySlotChange(slot,request);}catch(error){console.warn('Deferred element update failed',error);}},
 dispose(){if(!optional.dispose())return false;toggle.dispose();diagnosticOutput.remove();tapTrace.remove();return true;}
};
}
