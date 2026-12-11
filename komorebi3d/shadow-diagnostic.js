// Temporary diagnostic, only on explicitly requested test URL.
export function mountShadowDiagnostic(root,getState){
 if(!root||new URLSearchParams(location.search).get('shadowDiagnostic')!=='1')return;
 const panel=document.createElement('section');
 panel.style.cssText='margin:8px 0;padding:8px;border:1px solid #a5bcb0;border-radius:8px;font-size:12px;';
 const title=document.createElement('strong');title.textContent='影の診断（暫定）';panel.append(title);
 const latest=new Map(),records=[];
 let camera=null;
 const diagnostic={bias:.25,near:null,depthUnits:0,excludeSurfaces:false,camera(info,canvas){camera={...info,screen:canvas.id};},report(stats,gl){if(camera)latest.set(camera.screen+':'+stats.light,{...camera,...stats,light:stats.light===0?'sun':'moon'});}};
 globalThis.__komorebiShadowDiagnostic=diagnostic;
 function select(label,options,change){
  const row=document.createElement('label');row.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px;margin:6px 0;';
  const text=document.createElement('span');text.textContent=label;const field=document.createElement('select');
  for(const [value,name] of options){const o=document.createElement('option');o.value=value;o.textContent=name;field.append(o);}
  field.addEventListener('change',()=>{latest.clear();change(field.value);});row.append(text,field);panel.append(row);return field;
 }
 const bias=select('バイアス',[['25','25cm（現在）'],['15','15cm'],['10','10cm'],['0','0cm']],v=>diagnostic.bias=Number(v)/100);
 const near=select('near',[['auto','自動'],['0.1','0.1m'],['0.5','0.5m'],['1','1m'],['2','2m'],['4','4m']],v=>diagnostic.near=v==='auto'?null:Number(v));
 const depth=select('深度補正（GPU単位）',[['0','なし'],['1','+1'],['2','+2'],['4','+4'],['8','+8']],v=>diagnostic.depthUnits=Number(v));
 const surface=select('Surfaceの影',[['on','ON（通常）'],['off','OFF（比較）']],v=>diagnostic.excludeSurfaces=v==='off');
 const result=select('見た目',[['unknown','未評価'],['bad','ちらつく'],['better','改善した'],['good','解消した']],()=>{});
 const note=document.createElement('input');note.placeholder='メモ（影のずれ等）';note.style.width='100%';panel.append(note);
 const pre=document.createElement('textarea');pre.readOnly=true;pre.rows=8;pre.style.cssText='width:100%;font-size:11px;'; 
 const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.margin='6px 4px 6px 0';b.addEventListener('click',fn);panel.append(b);return b;};
 const capture=()=>{const s=getState();return {time:new Date().toISOString(),world:s.worldId,mode:s.renderMode,screens:s.screens,position:s.position,camera:s.camera,fps:s.status?.fps,settings:{biasCm:Number(bias.value),near:near.value,depthUnits:Number(depth.value),surface:surface.value},observed:result.value,note:note.value,render:[...latest.values()]};};
 const render=()=>{pre.value=JSON.stringify({current:capture(),records},null,2);};
 button('結果を記録',()=>{if(latest.size){records.push(capture());render();}});
 const copy=button('全診断ログをコピー',async()=>{render();try{await navigator.clipboard.writeText(pre.value);copy.textContent='コピー済み';}catch{pre.focus();pre.select();copy.textContent='選択したログをコピー';}});
 button('通常設定に戻す',()=>{bias.value='25';near.value='auto';depth.value='0';surface.value='on';diagnostic.bias=.25;diagnostic.near=null;diagnostic.depthUnits=0;diagnostic.excludeSurfaces=false;latest.clear();});
 panel.append(pre);root.prepend(panel);
 setInterval(()=>{if(document.activeElement!==pre)render();},1000);
}
