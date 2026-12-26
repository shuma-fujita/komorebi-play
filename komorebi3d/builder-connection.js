import {createOptionalConnection} from './optional-connection.js?v=connection-log-v2';
import {mountBuilderToggle} from './builder-toggle.js?v=editor-visibility-v1';
import {createConnectionDiagnostics} from './connection-diagnostics.js?v=lazy-floor-20261220';
// All Builder-specific integration belongs here; the game exposes only generic controls.
import {worldPreview} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@9e6046e39dc4defa8d6d45f4901e01d7e29fec4b/komorebi3d/maps/editor-world-access.js';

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
 return slot.view.updateElement({source:slot.source,tileId:slot.tileId,type:request.type,id:request.id,tags:next.tags,version:next.version});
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
const pluginUrl='https://shuma-fujita.github.io/komorebi-builder/komorebi3d/editor-plugin-host.js?v=isolated-preview-20261226';
const diagnosticOutput=document.createElement('pre');diagnosticOutput.id='builder-diagnostic';diagnosticOutput.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font:11px/1.5 monospace';diagnosticOutput.textContent='Builder未接続';document.querySelector('.runtime-status').appendChild(diagnosticOutput);
const diagnostics=createConnectionDiagnostics(message=>publishRuntimeStatus('builder-diagnostic',message));
let connectionError='',loginResume=null,restoringLogin=false,restoreStartedAt=0,lastRestoreAttempt=0,restoreAttempts=0,restoreFailure='';
const RESTORE_TIMEOUT_MS=30000,RESTORE_RETRY_MS=250;
function validLoginResume(value){
 const g=value?.game,e=value?.editor;
 return g?.world==='play'&&['matsudo','free'].includes(g.worldId)&&['A','B'].includes(g.screen)&&['A','B','compare'].includes(g.renderMode)&&['old','new'].includes(g.source)&&g.tile===(g.worldId==='free'?'-6_-4':'0_0')&&e?.mapSource===g.source&&e?.screen===g.screen&&[g.x,g.z,g.altitude,g.yaw,g.pitch,g.zoom].every(Number.isFinite)&&g.zoom>0&&['A','B'].every(side=>['old','new'].includes(g.screens?.[side]?.map)&&['A','B'].includes(g.screens?.[side]?.engine))&&g.screens[g.screen].map===g.source;
}
function restoreLoginFrame(){
 if(!restoringLogin||!loginResume||!optional.current)return;
 const {game:g,editor}=loginResume,slot=slots[g.screen],now=performance.now();
 if(!restoreStartedAt){restoreStartedAt=now;globalThis.komorebiOAuthTrace?.('restore-start');}
 if(now-restoreStartedAt>RESTORE_TIMEOUT_MS){
  globalThis.komorebiOAuthTrace?.('restore-failed');
  diagnostics.phase('oauth-restore-failed',restoreFailure||'地図・編集画面の復元がタイムアウトしました');
  publishRuntimeStatus('label-status','編集画面の復元に失敗しました: '+(restoreFailure||'準備待ちがタイムアウトしました'));
  loginResume=null;restoringLogin=false;host.setSuspended(false);host.setMode(g.renderMode);
  return;
 }
 // The world must finish loading and render at least one frame before Builder
 // can attach the correct label layer and reopen its editor.
 if(!slot?.view.ready||!slot.view.getMapViewState()?.ready)return;
 if(now-lastRestoreAttempt<RESTORE_RETRY_MS)return;
 lastRestoreAttempt=now;restoreAttempts++;
 try{
  if(slot.source!==g.source||slot.tileId!==g.tile)throw Error('復元先の地図が一致しません');
  if(!optional.current.restore(g.screen,editor,g.gesture))throw Error('Builderが編集対象をまだ復元できません');
  globalThis.komorebiOAuthTrace?.('restore-ok');
  loginResume=null;restoringLogin=false;restoreFailure='';
  host.setReturnMode(g.renderMode);diagnostics.phase('oauth-restore-ok','attempts='+restoreAttempts);
  host.setSuspended(false);
 }catch(error){
  restoreFailure=String(error?.message||error);
  if(restoreAttempts===1||restoreAttempts%20===0){globalThis.komorebiOAuthTrace?.('restore-retry');diagnostics.phase('oauth-restore-retry','attempts='+restoreAttempts+' '+restoreFailure);}
 }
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
 load:()=>import(pluginUrl).then(module=>{if(restoringLogin)loginResume=module.oauthLoginResume??null;return module;}),
 mount:module=>module.mount({
  surface:view.surface,view,createMeshGeometry,worldPreview,independentPreview:true,onPreviewFrame:host.onSceneFrame,onPreviewError:(side,error)=>publishRuntimeStatus('renderer-status',side+' 編集描画失敗: '+error.message),isVisible:side=>host.isMapWorld()&&visible(side),
  getCameraPointerCount:()=>engineInputAdapter.cameraPointers.size,
  getViewport(side){
   const slot=slots[side],state=slot?.view.getMapViewState();
   if(!state)return null;
   return {...state,ready:true,complete:state.ready,identity:slot,canvas:side==='A'?view.canvasA:view.canvasB};
  },
  pickBuilding:(side,x,y,width,height)=>slots[side]?.view.pickBuildingAt(x,y,width,height)??null,
  getBuildingOccupants:(side,feature)=>slots[side]?.view.getBuildingOccupants(feature),
  getBuildingFacadeDecision:(side,feature)=>slots[side]?.view.getBuildingFacadeDecision(feature),
  getTenantFacades:()=>Object.values(slots).find(slot=>slot&&visible(Object.keys(slots).find(side=>slots[side]===slot)))?.view.getTenantFacades()??'off',
  // The connected module owns editing and produces generic isolated scenes.
  captureGameState:side=>{const slot=slots[side];if(!slot||!host.isMapWorld())return null;return {...host.captureGameState(),world:'play',screen:side,source:slot.source,tile:slot.tileId};},applyElementChange,getElementState:(side,type,id)=>slots[side]?.view.getElementState(type,id),
  onEditing:open=>setPreviewMode(open),getLogoDiagnostics:(side,key,ids)=>slots[side]?.view.getLogoDiagnostics(key,ids),getLogoResourceDiagnostics:ids=>Object.fromEntries(['A','B'].map(side=>[side,slots[side]?.view.getLogoDiagnostics('',ids)?.failed??null])),onDiagnostic:event=>diagnostics.record(event)
 }),
 onState:state=>{toggle.setState(state);publishRuntimeStatus('label-status',connectionError|| (state.busy?'Builder接続中…':state.enabled?'Builder接続済み':'Builder未接続'));},
 onPhase:phase=>diagnostics.phase(phase,phase==='import-start'?pluginUrl:''),
 onError:(error,phase)=>{connectionError='Builder接続失敗 ['+phase+']: '+(error?.name||'Error')+': '+(error?.message||String(error));diagnostics.phase('error',connectionError);publishRuntimeStatus('label-status',connectionError);console.error('Builder connection',phase,error);}
});
publishRuntimeStatus('label-status','建物ラベル：Builder専用');
const toggle=mountBuilderToggle(view.surface,{onToggle:()=>{connectionError='';diagnostics.startAttempt();diagnostics.phase('hammer-tap',optional.state.enabled?'OFF':'ON');void optional.toggle();}});

return {
 prepareStartup,
 frame(){if(!optional.current)return;try{optional.current.frame();restoreLoginFrame();}catch(error){publishRuntimeStatus('label-status','Builder表示失敗: '+error.message);}},
 mapLoaded(slot){globalThis.komorebiOAuthTrace?.('map-ready');const requests=pending.get(slot);if(!requests)return;pending.delete(slot);for(const request of requests.values())try{applySlotChange(slot,request);}catch(error){console.warn('Deferred element update failed',error);}},
 dispose(){if(!optional.dispose())return false;toggle.dispose();diagnosticOutput.remove();return true;}
};
}
