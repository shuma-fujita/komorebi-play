// Worker entry must be served from the same origin as the Play document.
// Queue requests until the pinned World worker module has installed its handler.
const pending=[];
self.onmessage=e=>pending.push(e);
self.postMessage({stage:'module-import'});
try{
 await import('https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@6575a61a9a88b68ad1aa5a172d520263ebd931db/komorebi3d/physical-sky-worker.js');
 const run=self.onmessage;
 self.postMessage({stage:'calculation'});
 for(const e of pending)run(e);
 pending.length=0;
}catch(error){
 self.postMessage({stage:'module-import',error:String(error?.stack||error)});
}
