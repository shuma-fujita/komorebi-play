// Optional module lifecycle. The host supplies the loader and connection context.
// Loading is triggered by an explicit request, not by constructing the controller.
export function createOptionalConnection({load,mount,onState=()=>{},onError=()=>{},onPhase=()=>{}}){
 let active=null,loading=null,closed=false;
 const state=()=>({enabled:active!==null,busy:loading!==null});
 const publish=()=>onState(state());
 function enable(){
  if(closed)return Promise.resolve(false);
  if(loading)return loading;
  if(active)return Promise.resolve(true);
  // Defer entry until loading has been assigned, even for synchronous loaders.
  let phase='import-start';
  loading=Promise.resolve().then(()=>{onPhase('import-start');return load();}).then(module=>{
   onPhase('import-ok');phase='mount-start';
   if(closed)return false;
   onPhase('mount-start');
   const connection=mount(module);
   if(!connection||typeof connection.dispose!=='function')throw Error('Invalid optional connection');
   active=connection;onPhase('mount-ok');return true;
  }).catch(error=>{const step=phase.split('-')[0];onPhase(step+'-failed');onError(error,step);return false;}).finally(()=>{loading=null;publish();});
  publish();return loading;
 }
 function disable(){
  if(loading)return false;
  if(!active)return true;
  try{onPhase('dispose-start');if(active.dispose()===false){onPhase('dispose-blocked');return false;}}
  catch(error){onPhase('dispose-failed');onError(error,'dispose');return false;}
  active=null;onPhase('dispose-ok');publish();return true;
 }
 return {
  get state(){return state();},get current(){return active;},enable,disable,
  toggle(){return loading?loading:active?Promise.resolve(disable()):enable();},
  dispose(){if(!disable())return false;closed=true;return true;}
 };
}
