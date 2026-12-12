// Optional module lifecycle. The host supplies the loader and connection context.
// Loading is triggered by an explicit request, not by constructing the controller.
export function createOptionalConnection({load,mount,onState=()=>{},onError=()=>{}}){
 let active=null,loading=null,closed=false;
 const state=()=>({enabled:active!==null,busy:loading!==null});
 const publish=()=>onState(state());
 function enable(){
  if(closed)return Promise.resolve(false);
  if(loading)return loading;
  if(active)return Promise.resolve(true);
  // Defer entry until loading has been assigned, even for synchronous loaders.
  loading=Promise.resolve().then(load).then(module=>{
   if(closed)return false;
   const connection=mount(module);
   if(!connection||typeof connection.dispose!=='function')throw Error('Invalid optional connection');
   active=connection;return true;
  }).catch(error=>{onError(error);return false;}).finally(()=>{loading=null;publish();});
  publish();return loading;
 }
 function disable(){
  if(loading)return false;
  if(!active)return true;
  try{if(active.dispose()===false)return false;}
  catch(error){onError(error);return false;}
  active=null;publish();return true;
 }
 return {
  get state(){return state();},get current(){return active;},enable,disable,
  toggle(){return loading?loading:active?Promise.resolve(disable()):enable();},
  dispose(){if(!disable())return false;closed=true;return true;}
 };
}
