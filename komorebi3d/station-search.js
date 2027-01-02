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
   button.addEventListener('pointerdown',e=>e.preventDefault());
   button.addEventListener('click',e=>{e.preventDefault();log('駅選択確定: '+station.name);onSelect(station);input.value=station.name;list.hidden=true;host.style.zIndex='';log('検索候補を閉じる: 選択');input.blur();});
   list.append(button);
  }
  list.hidden=!list.childElementCount;
  host.style.zIndex=list.hidden?'':'31';
  log('検索候補 '+(list.hidden?'非表示':'表示')+': '+q+' / '+list.childElementCount+'件');
 }
 input.addEventListener('input',render);
 input.addEventListener('focus',()=>{log('検索欄 focus');render();});
 input.addEventListener('blur',()=>{log('検索欄 blur: 候補を閉じる');list.hidden=true;host.style.zIndex='';});
 fetch(new URL('./stations.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('stations '+r.status);return r.json();}).then(data=>{stations=data;if(doc.activeElement===input)render();}).catch(error=>console.warn('Station search unavailable',error));
}
