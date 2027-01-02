export function resolveStations(data){
 const stations=new Map();
 for(const [route,entries] of Object.entries(data)){
  if(route==='common')continue;
  for(const entry of entries){
   const station=entry.ref?{name:entry.ref,...data.common[entry.ref]}:entry;
   if(!station.name||!Number.isFinite(station.lat)||!Number.isFinite(station.lon))throw Error('Invalid station: '+JSON.stringify(entry));
   stations.set(station.name,station);
  }
 }
 return [...stations.values()];
}
export function mountStationSearch(input,onSelect,onLog=()=>{}){
 if(!input)return;
 const doc=input.ownerDocument,host=input.parentElement;
 const list=doc.createElement('div');
 list.hidden=true;
 list.style.cssText='position:absolute;top:100%;left:0;right:0;max-height:200px;overflow:auto;background:#172b23;border-radius:8px;touch-action:auto';
 host.append(list);
 const log=message=>{try{onLog(message);}catch(error){console.warn('Search log unavailable',error);}};
 let stations=[];
 function render(){
  list.replaceChildren();
  const q=input.value.trim();
  for(const station of q?stations.filter(s=>s.name.includes(q)):[]){
   const button=doc.createElement('button');
   button.type='button';button.textContent=station.name;
   button.style.cssText='display:block;width:100%;padding:10px;text-align:left;color:inherit;background:transparent;border:0;font:inherit';
   for(const type of ['touchstart','touchend','touchcancel','pointerdown','pointerup','pointercancel','click']){
    button.addEventListener(type,e=>log('検索候補 '+station.name+' '+type+' ('+(e.pointerType||'')+')'),{capture:true,passive:true});
   }
   let gesture=null,selected=false;
   function select(source){
    if(selected||list.hidden||!list.contains(button))return;
    selected=true;
    log('駅選択確定: '+station.name+' / '+source);
    onSelect(station);input.value=station.name;list.hidden=true;host.style.zIndex='';log('検索候補を閉じる: 選択');input.blur();
   }
   button.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    e.preventDefault();
   });
   button.addEventListener('pointermove',e=>{
    if(gesture?.id===e.pointerId&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>10)gesture.moved=true;
   });
   button.addEventListener('pointercancel',()=>{gesture=null;log('駅選択キャンセル: '+station.name);});
   button.addEventListener('pointerup',e=>{
    if(gesture?.id!==e.pointerId)return;
    const g=gesture;gesture=null;
    if(g.moved||Math.hypot(e.clientX-g.x,e.clientY-g.y)>10||!button.contains(doc.elementFromPoint(e.clientX,e.clientY))){
     log('駅選択キャンセル: 移動または範囲外 '+station.name);return;
    }
    e.preventDefault();select('pointerup');
   });
   button.addEventListener('click',e=>{
    e.preventDefault();
    if(e.detail===0)select('keyboard click');
   });
   list.append(button);
  }
  list.hidden=!list.childElementCount;
  host.style.zIndex=list.hidden?'':'31';
  log('検索候補 '+(list.hidden?'非表示':'表示')+': '+q+' / '+list.childElementCount+'件');
 }
 input.addEventListener('input',render);
 input.addEventListener('focus',()=>{log('検索欄 focus');render();});
 input.addEventListener('blur',()=>{log('検索欄 blur: 候補を閉じる');list.hidden=true;host.style.zIndex='';});
 fetch(new URL('./stations.json?v=20270102-routes-v1',import.meta.url)).then(r=>{if(!r.ok)throw Error('stations '+r.status);return r.json();}).then(data=>{stations=resolveStations(data);if(doc.activeElement===input)render();}).catch(error=>console.warn('Station search unavailable',error));
}
