// Shared atmosphere preview and product sky-fusion data source. Preview controls do not write the game clock or settings.
import {loadSkyFusionData,fusedSkyDisplay,skyFusionFrame,skyFusionAmbient} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@47d40406051f8ae4c4461308f48b1db3fc69842d/engine/graphics/renderer/SkyFusion.js';
let fusionData=null;
const fusionReady=loadSkyFusionData().then(data=>{fusionData=data;return true;}).catch(error=>{console.warn('Sky fusion unavailable',error);return false;});
export async function prepareFusionFrame(){return await fusionReady?sun=>skyFusionFrame(fusionData,sun):null;}
export async function prepareSkyAmbient(){return await fusionReady?sun=>skyFusionAmbient(fusionData,sun):null;}
const RAD=Math.PI/180,NS='http://www.w3.org/2000/svg';
export function sampleSkyPreview(solarElevation,viewElevation,relativeAzimuth){
 return '#'+fusedSkyDisplay(fusionData,solarElevation,viewElevation,relativeAzimuth).map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
}
// Shared sky globe panel. Viewer heading remains fixed; the celestial world rotates about Y.
// Orthographic camera looks slightly down from the side so the horizon and meridians
// are visible. Every visible sky pixel uses the existing atmospheric color sampler.
export function mountSkyGlobePreview(doc,root){
 root.style.gap='3px';
 const make=(tag,attrs={},text)=>{const el=doc.createElement(tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el;};
 const svg=(tag,attrs={},text)=>{const el=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el;};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 let solar=0,elevation=0,azimuth=0,dirty=true;
 const size=280,cx=140,cy=140,R=112;
 const tilt=18*RAD,ct=Math.cos(tilt),st=Math.sin(tilt);
 // Camera at +X and above the horizon; screen right is -Z.
 const project=([x,y,z])=>[cx-R*z,cy-R*(ct*y-st*x),ct*x+st*y];
 const rotate=([x,y,z],a)=>[x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a)];
 const dir=(e,a)=>[Math.cos(e)*Math.sin(a),Math.sin(e),Math.cos(e)*Math.cos(a)];
 root.append(make('strong',{style:'font-size:13px'},'大気の色分布'));
 const scene=make('div',{style:'position:relative;width:100%;max-width:300px;aspect-ratio:1;align-self:center;flex-shrink:0'});
 const canvas=make('canvas',{width:160,height:160,style:'position:absolute;inset:0;width:100%;height:100%'});
 const ctx=canvas.getContext('2d');
 const chart=svg('svg',{viewBox:'0 0 280 280',role:'img','aria-label':'天球・太陽・中心からの視線方向',style:'position:absolute;inset:0;width:100%;height:100%'});
 const guides=svg('g'),rays=svg('g'),marks=svg('g');chart.append(guides,rays,marks);scene.append(canvas,chart);root.append(scene);
 const note=make('small',{style:'font-size:11px;color:#a7bbae;line-height:1.4'},'黄：太陽　青：中心からの視線　点線：地平線・子午線');
 root.append(note);
 const swatch=make('span',{style:'display:inline-block;width:20px;height:20px;border:1px solid #a7bbae;border-radius:4px;flex-shrink:0'});
 const value=make('span',{style:'font-size:12px'});
 const readout=make('div',{style:'display:flex;align-items:center;gap:6px'});readout.append(swatch,value);root.append(readout);
 const range=(label,min,max,step,initial,color,onChange)=>{
  const wrap=make('label',{style:'display:grid;gap:0;font-size:12px'}),head=make('span',{style:'display:flex;justify-content:space-between'}),out=make('output',{},initial+'°'),input=make('input',{type:'range',min,max,step,value:initial,'aria-label':label,style:'width:100%;min-width:0;height:24px;margin:0;accent-color:'+color+';touch-action:pan-y'});
  head.append(make('span',{},label),out);wrap.append(head,input);root.append(wrap);
  input.oninput=()=>{const n=Number(input.value);out.textContent=n.toLocaleString('ja-JP')+'°';onChange(n);};
 };
 range('太陽仰角',-90,90,.1,solar,'#eac36d',v=>{solar=v;dirty=true;render();});
 range('視線仰角（上下）',0,90,1,elevation,'#69b9ff',v=>{elevation=v;render();});
 range('相対方位角（球の横回転）',0,180,1,azimuth,'#729d7d',v=>{azimuth=v;dirty=true;render();});
 root.append(make('small',{style:'color:#a7bbae;line-height:1.5'},'観測者を中心に固定して天球を水平回転します。地平線より下は大気データの対象外。観測高度0m固定。太陽・月の円盤と霧を除く。ゲーム内の時刻・描画には影響しません。'));
 // Precompute visible hemisphere directions; no 3D engine or geometry allocation per pixel.
 const n=canvas.width,buffer=ctx.createImageData(n,n),pixels=[];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=((x+.5)*size/n-cx)/R,v=(cy-(y+.5)*size/n)/R,q=1-u*u-v*v;
  if(q<0)continue;
  const w=Math.sqrt(q),d=[ct*w-st*v,st*w+ct*v,-u],e=Math.asin(clamp(d[1],-1,1))/RAD;
  pixels.push({i:4*(y*n+x),e,a:Math.atan2(d[0],d[2])/RAD});
 }
 function colors(){
  // A rotated globe has solar azimuth -azimuth relative to the fixed viewer.
  // Cache angular bins to avoid repeated LUT lookups for adjacent pixels.
  const cache=new Map();
  for(const px of pixels){
   let rgb;
   if(px.e<0)rgb=[31,43,36];
   else{
    const a=Math.abs(((px.a+azimuth+540)%360)-180),e=Math.round(px.e),b=Math.round(a/2)*2,key=e*181+b;
    rgb=cache.get(key);
    if(!rgb){const h=sampleSkyPreview(solar,e,b);rgb=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];cache.set(key,rgb);}
   }
   buffer.data.set([rgb[0],rgb[1],rgb[2],255],px.i);
  }
  ctx.putImageData(buffer,0,0);dirty=false;
 }
 function curve(points,color,width=1){
  // Rear segments stay visible but faint to preserve the globe's 3D context.
  for(const front of [false,true]){
   let d='',pen=false;
   for(const p of points){const [x,y,z]=project(p),visible=(z>=0)===front;if(!visible){pen=false;continue;}d+=(pen?'L':'M')+x+' '+y;pen=true;}
   guides.append(svg('path',{d,fill:'none',stroke:color,'stroke-width':width,'stroke-opacity':front?.75:.28,'stroke-dasharray':front?'4 3':'2 4'}));
  }
 }
 function ray(direction,color,arrow){
  const [x,y,z]=project(direction),len=Math.hypot(x-cx,y-cy);
  rays.append(svg('line',{x1:cx,y1:cy,x2:x,y2:y,stroke:color,'stroke-width':2,'stroke-dasharray':arrow&&z>=0?'none':'4 3','stroke-opacity':z>=0?1:.65}));
  if(arrow&&len>1){
   const dx=(x-cx)/len,dy=(y-cy)/len;
   marks.append(svg('path',{d:'M'+(x-9*dx+4*dy)+' '+(y-9*dy-4*dx)+' L'+x+' '+y+' L'+(x-9*dx-4*dy)+' '+(y-9*dy+4*dx),stroke:color,'stroke-width':2.3,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'}));
  }else if(arrow)marks.append(svg('circle',{cx:x,cy:y,r:4,fill:color}));
  else{
   const g=svg('g',{transform:'translate('+x+' '+y+')',stroke:color,'stroke-width':1.5,'stroke-linecap':'round',opacity:z>=0?1:.7});
   g.append(svg('circle',{r:6,fill:color,'fill-opacity':z>=0?1:.25}));
   for(let i=0;i<8;i++){const a=i*Math.PI/4;g.append(svg('line',{x1:9*Math.cos(a),y1:9*Math.sin(a),x2:12*Math.cos(a),y2:12*Math.sin(a)}));}
   marks.append(g);
  }
 }
 function render(){
  if(dirty)colors();
  guides.replaceChildren();rays.replaceChildren();marks.replaceChildren();
  guides.append(svg('circle',{cx,cy,r:R,stroke:'#a7bbae','stroke-width':1,fill:'none'}));
  const spin=-azimuth*RAD;
  const steps=Array.from({length:145},(_,i)=>i*Math.PI/72);
  curve(steps.map(a=>[Math.sin(a),0,Math.cos(a)]),'#d5e5d8',1.1);
  for(const a of [0,Math.PI/2])curve(steps.map(t=>rotate([Math.sin(t)*Math.sin(a),Math.cos(t),Math.sin(t)*Math.cos(a)],spin)),'#d5e5d8');
  const sun=dir(solar*RAD,spin),view=dir(elevation*RAD,0);
  ray(sun,'#eac36d',false);ray(view,'#69b9ff',true);
  marks.append(svg('circle',{cx,cy,r:3.5,fill:'#e2eee5',stroke:'#23392b','stroke-width':1}));
  for(const [p,label] of [[[0,1,0],'天頂 90°'],[[0,-1,0],'−90°']]){
   const [x,y]=project(p);marks.append(svg('text',{x,y:y+(p[1]>0?-9:14),fill:'#a7bbae','font-size':'10','text-anchor':'middle'},label));
  }
  const color=sampleSkyPreview(solar,elevation,azimuth);swatch.style.background=color;value.textContent='視線方向の色 '+color.toUpperCase();
 }
 fusionReady.then(()=>{dirty=true;render();});render();
 return {render};
}
