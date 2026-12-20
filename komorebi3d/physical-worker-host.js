// Worker entry must be served from the same origin as the Play document.
// Queue requests until the pinned World worker module has installed its handler.
const pending=[];
self.onmessage=e=>pending.push(e);
self.postMessage({stage:'module-import'});
try{
 await import('https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@eb00e4b2127e089381c0fe4253af4d425eb06606/komorebi3d/physical-sky-worker.js');
 const run=self.onmessage;
 self.postMessage({stage:'calculation'});
 for(const e of pending)run(e);
 pending.length=0;
}catch(error){
 self.postMessage({stage:'module-import',error:String(error?.stack||error)});
}
