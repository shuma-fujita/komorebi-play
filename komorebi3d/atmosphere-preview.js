// Mock-only physical-coordinate preview. No game settings, clock writes or renderer startup.
import {skyRadiance,skyDisplayRgb} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@50da336b0d6eaa83c680c817e9144906cb5b878a/engine/graphics/renderer/AtmosphereModel.js';
const RAD=Math.PI/180,NS='http://www.w3.org/2000/svg';
export function sampleSkyPreview(solarElevation,viewElevation,relativeAzimuth){
 const s=solarElevation*RAD,e=viewElevation*RAD,a=relativeAzimuth*RAD;
 const sun=[0,Math.sin(s),-Math.cos(s)],view=[Math.cos(e)*Math.sin(a),Math.sin(e),-Math.cos(e)*Math.cos(a)];
 return '#'+skyDisplayRgb(skyRadiance(view,sun)).map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
}
export function mountSkyPreview(doc,root){
 const make=(tag,attrs={},text)=>{const el=doc.createElement(tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el;};
 const svg=(tag,attrs={},text)=>{const el=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el;};
 let azimuth=0,angle=0,height=0,dirty=true;
 root.append(make('strong',{},'大気の色分布'),make('small',{style:'color:#a7bbae'},'現行軽量モデル・UI検証用'));
 const controls=make('div',{style:'display:flex;gap:4px'});root.append(controls);
 const buttons=[0,90,180].map(a=>{const b=make('button',{type:'button',style:'flex:1;min-width:0;padding:8px 2px;border:1px solid #40594a;border-radius:7px;color:inherit;font:inherit'},a+'°');controls.append(b);b.onclick=()=>{az.set(a);};return b;});
 const range=(label,min,max,step,value,unit,onChange)=>{
  const wrap=make('label',{style:'display:grid;gap:4px'}),head=make('span',{style:'display:flex;justify-content:space-between'}),out=make('output'),input=make('input',{type:'range',min,max,step,value,'aria-label':label,style:'width:100%;accent-color:#729d7d;touch-action:pan-y'});
  head.append(make('span',{},label),out);wrap.append(head,input);root.append(wrap);
  const set=v=>{input.value=String(v);out.textContent=Number(v).toLocaleString('ja-JP')+unit;onChange(Number(v));};
  input.oninput=()=>set(Number(input.value));out.textContent=value+unit;return {set};
 };
 const az=range('太陽との相対方位角',0,180,1,0,'°',v=>{azimuth=v;dirty=true;render();});
 const chart=svg('svg',{viewBox:'0 0 340 322',role:'img','aria-label':'太陽仰角と視線仰角による空の色分布',style:'display:block;width:100%;max-width:340px;height:auto;align-self:center'});
 const cells=svg('g'),guide=svg('g'),hand=svg('g');chart.append(cells,guide,hand);root.append(chart);
 const theta=d=>d*1.5*RAD,point=(r,a)=>[170+r*Math.sin(a),161-r*Math.cos(a)],p=(r,a)=>point(r,a).join(' ');
 const arc=(r,a,b)=>'M'+p(r,a)+' A'+r+' '+r+' 0 '+(b-a>Math.PI?1:0)+' 1 '+p(r,b);
 for(const r of [44,88,132])guide.append(svg('path',{d:arc(r,theta(-90),theta(90)),fill:'none',stroke:'#92a79a','stroke-opacity':'.6','stroke-dasharray':'3 3','stroke-width':'.7'}));
 for(let d=-90;d<=90;d+=15){const a=theta(d),[x1,y1]=point(134,a),[x2,y2]=point(140,a);guide.append(svg('line',{x1,y1,x2,y2,stroke:'#819b88'}));if(d%30===0){const [x,y]=point(151,a);guide.append(svg('text',{x,y:y+4,fill:'#a7bbae','font-size':'10','text-anchor':'middle'},(d>0?'+':'')+d+'°'));}}
 const line=svg('line',{x1:170,y1:161,stroke:'#fff','stroke-width':1.5});hand.append(line,svg('circle',{cx:170,cy:161,r:4,fill:'#111d17',stroke:'#819b88'}));
 chart.append(svg('text',{x:170,y:313,fill:'#a7bbae','font-size':12,'text-anchor':'middle'},'円周：太陽仰角'));
 const legend=make('div',{style:'display:flex;justify-content:space-between;color:#a7bbae;font-size:11px'});legend.append(make('span',{},'中心：地平線 0°'),make('span',{},'外周：天頂 90°'));root.append(legend);
 const updateHand=()=>{const [x,y]=point(138,theta(angle));line.setAttribute('x2',x);line.setAttribute('y2',y);};
 range('太陽仰角',-90,90,.1,angle,'°',v=>{angle=v;updateHand();});
 range('観測高度',0,100000,100,height,' m',v=>{height=v;});
 root.append(make('small',{style:'color:#a7bbae;line-height:1.5'},'観測高度は入力UIのみ（現行モデルの色には未反映）。太陽・月の円盤と霧を除く。ゲーム内の時刻・描画には影響しません。'));
 function render(){
  buttons.forEach((b,i)=>{const selected=[0,90,180][i]===azimuth;b.style.background=selected?'#34563e':'#1b2c21';b.setAttribute('aria-pressed',String(selected));});updateHand();
  if(!dirty)return;
  const fragment=doc.createDocumentFragment();
  for(let i=0;i<120;i++)for(let k=0;k<24;k++){
   const a=theta(-90+i*1.5),b=theta(-90+Math.min(120,i+1.02)*1.5),r=5+k*127/24,R=5+(k+1)*127/24;
   const color=sampleSkyPreview(-90+(i+.5)*1.5,(k+.5)*90/24,azimuth);
   fragment.append(svg('path',{d:'M'+p(r,a)+' L'+p(R,a)+' A'+R+' '+R+' 0 0 1 '+p(R,b)+' L'+p(r,b)+' A'+r+' '+r+' 0 0 0 '+p(r,a)+'Z',fill:color,stroke:color,'stroke-width':'.35'}));
  }
  cells.replaceChildren(fragment);dirty=false;
 }
 return {render};
}
