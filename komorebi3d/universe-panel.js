// UI-only controls, shared by mock and future live connection.
export const UNIVERSE_DEFAULTS=Object.freeze({guides:true,sunHalo:1,moonGain:100000,starGain:1});
export function mountUniverseControls(doc,root,{initial=UNIVERSE_DEFAULTS,onChange=()=>{}}={}){
 let state={...UNIVERSE_DEFAULTS,...initial};
 const make=(tag,style,text)=>{const e=doc.createElement(tag);e.style.cssText=style;if(text!==undefined)e.textContent=text;return e;};
 const rowStyle='display:flex;align-items:center;justify-content:space-between;gap:6px;font-weight:700;font-size:12px;min-width:0';
 const line=make('div',rowStyle),toggle=make('button','flex:none;min-height:44px;min-width:66px;border:1px solid #56745e;border-radius:22px;color:#d5e5d8;touch-action:manipulation');
 toggle.type='button';toggle.setAttribute('role','switch');toggle.setAttribute('aria-label','月・太陽の軌跡');line.append(make('span','','月・太陽の軌跡'),toggle);root.append(line);
 const controls=[];
 for(const [key,label,min,max,step] of [['sunHalo','太陽の眩しさ',0,10,.1],['moonGain','月光増幅倍率',1,200000,1],['starGain','恒星の明るさ',0,10,.1]]){
  const group=make('div','border-top:1px solid #40594a;padding-top:8px;display:grid;gap:3px;min-width:0');
  const header=make('label',rowStyle),out=make('output','font-variant-numeric:tabular-nums;white-space:nowrap');
  const input=make('input','width:100%;min-width:0;height:44px;margin:0;accent-color:#729d7d;touch-action:pan-y');
  input.type='range';input.min=min;input.max=max;input.step=step;input.id='universe-'+key;header.htmlFor=input.id;header.append(make('span','',label),out);
  const ends=make('div','display:flex;justify-content:space-between;color:#91a899;font-size:11px');ends.append(make('span','',min.toLocaleString('ja-JP')+'×'),make('span','',max.toLocaleString('ja-JP')+'×'));
  group.append(header,input,ends);root.append(group);controls.push({key,input,out});
  input.addEventListener('input',()=>{state[key]=Number(input.value);render();onChange({...state});});
 }
 const reset=make('button','min-height:44px;flex:none;border:1px solid #56745e;border-radius:7px;background:#1b2c21;color:#d5e5d8;touch-action:manipulation','初期値に戻す');reset.type='button';root.append(reset);
 function render(){toggle.textContent=state.guides?'ON':'OFF';toggle.style.background=state.guides?'#34563e':'#26332a';toggle.setAttribute('aria-checked',String(state.guides));for(const {key,input,out} of controls){input.value=String(state[key]);out.textContent=(key==='moonGain'?state[key].toLocaleString('ja-JP'):state[key].toFixed(1))+'×';}}
 toggle.addEventListener('click',()=>{state.guides=!state.guides;render();onChange({...state});});
 reset.addEventListener('click',()=>{state={...UNIVERSE_DEFAULTS};render();onChange({...state});});
 render();return {getSettings:()=>({...state})};
}
