import {solarDisplayAt} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@659ba17f5120bc764e2697d2247e9d0f49867009/engine/graphics/renderer/SolarTransfer.js';
import {sunHaloProfile,SUN_DISC_ANGULAR_RADIUS} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@659ba17f5120bc764e2697d2247e9d0f49867009/engine/graphics/renderer/SunDisplay.js';
import {skyRadiance,skyDisplayRgb} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@659ba17f5120bc764e2697d2247e9d0f49867009/engine/graphics/renderer/AtmosphereModel.js';
export function mountSolarPanel(doc,root,{getSettings,onChange,getLive=()=>null}){
 const rad=Math.PI/180,clamp=x=>Math.max(0,Math.min(1,x));
 const make=(tag,text,css)=>{const e=doc.createElement(tag);if(text)e.textContent=text;if(css)e.style.cssText=css;return e;};
 const title=make('strong','太陽の仰角と透過色');root.append(title);
 const canvas=make('canvas',null,'width:100%;border-radius:10px;display:block');canvas.width=340;canvas.height=218;root.append(canvas);
 const bg=make('select',null,'width:100%;padding:8px');for(const [v,t] of [['sky','空背景'],['black','黒背景'],['gray','灰色背景']]){const o=make('option',t);o.value=v;bg.append(o);}root.append(bg);
 const graph=make('canvas',null,'width:100%;display:block');graph.width=340;graph.height=190;root.append(graph);
 const sync=make('input');sync.type='checkbox';sync.checked=true;const label=make('label','ゲーム内の太陽位置・観測高度と同期','display:flex;gap:8px;align-items:center');label.prepend(sync);
 function range(name,min,max,step,value,unit,change){const line=make('label',null,'display:grid;gap:5px');const head=make('span',null,'display:flex;justify-content:space-between');const out=make('output');head.append(make('span',name),out);const input=make('input',null,'width:100%;accent-color:#729d7d');input.type='range';Object.assign(input,{min,max,step,value});line.append(head,input);root.append(line);const set=v=>{input.value=String(v);out.textContent=Number(v).toLocaleString('ja-JP',{maximumFractionDigits:2})+unit;};set(value);input.addEventListener('input',()=>{set(Number(input.value));change(Number(input.value));});return {input,set};}
 let angle=3,height=25,last='',live=null;
 const ar=range('太陽仰角',-90,90,.05,angle,'°',v=>{angle=v;render(true);});
 const hr=range('観測高度',0,100000,25,height,' m',v=>{height=v;render(true);});
 root.append(label,make('hr'),make('strong','ハロー設定'));
 const gain=range('ハローの明るさ',0,10,.1,getSettings().sunHalo,'×',v=>{onChange({sunHalo:v});render(true);});
 const radius=range('ハローの広がり',1,8,.1,getSettings().sunHaloRadius,'×',v=>{onChange({sunHaloRadius:v});render(true);});
 const info=make('small',null,'color:#a7bbae');root.append(info);
 const reset=make('button','初期値に戻す','padding:10px;border:1px solid #40594a;border-radius:20px;background:transparent;color:inherit');reset.type='button';reset.onclick=()=>{onChange({sunHalo:1,sunHaloRadius:4.2});render(true);};root.append(reset);
 const rgb=v=>'rgb('+v.map(x=>Math.round(clamp(x)*255)).join(',')+')';
 function render(force=false){
  if(root.style.display==='none'||root.closest('[hidden]'))return;
  if(sync.checked){live=getLive();if(live&&Number.isFinite(live.angleDeg)&&Number.isFinite(live.heightM)){angle=live.angleDeg;height=live.heightM;}}
  ar.input.disabled=hr.input.disabled=sync.checked;ar.set(angle);hr.set(height);
  const settings=getSettings();gain.set(settings.sunHalo);radius.set(settings.sunHaloRadius);
  const key=[angle.toFixed(3),height.toFixed(1),settings.sunHalo,settings.sunHaloRadius,bg.value,sync.checked,Boolean(live)].join('|');if(!force&&key===last)return;last=key;
  const sample=sync.checked&&live&&Number.isFinite(live.relativeY)?live:solarDisplayAt(height,Math.sin(angle*rad));
  const visible=angle+SUN_DISC_ANGULAR_RADIUS/rad>sample.horizonDeg;
  const ctx=canvas.getContext('2d'),im=ctx.createImageData(canvas.width,canvas.height),halo=settings.sunHaloRadius,disc=18,cy=105,cx=170;
  const sun=[Math.cos(angle*rad),Math.sin(angle*rad),0];
  const background=bg.value==='black'?[0,0,0]:bg.value==='gray'?[.47,.47,.47]:skyDisplayRgb(skyRadiance(sun,sun));
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
   const r=Math.hypot(x-cx,y-cy)/(disc*halo),rayAngle=angle+Math.atan((cy-y)/disc*Math.tan(.85*rad))/rad;
   const {core,glow}=visible&&r<=1&&rayAngle>=sample.horizonDeg?sunHaloProfile(r,halo,settings.sunHalo,sample.gain):{core:0,glow:0};
   const k=(y*canvas.width+x)*4;for(let j=0;j<3;j++){const warm=background[j]+(sample.halo[j]-background[j])*glow;im.data[k+j]=255*clamp(warm+(sample.rgb[j]-warm)*core);}im.data[k+3]=255;
  }ctx.putImageData(im,0,0);
  const g=graph.getContext('2d');g.clearRect(0,0,340,190);g.lineWidth=20;
  for(let a=0;a<90;a++){g.strokeStyle=rgb(solarDisplayAt(height,Math.sin(a*rad)).rgb);g.beginPath();g.arc(265,150,113,Math.PI+a*rad,Math.PI+(a+1.1)*rad);g.stroke();}
  g.fillStyle='#a7bbae';g.font='11px system-ui';g.textAlign='center';
  for(const a of [0,15,30,45,60,75,90])g.fillText(a+'°',265-137*Math.cos(a*rad),154-137*Math.sin(a*rad));
  const a=Math.max(0,Math.min(90,angle))*rad;g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.moveTo(265,150);g.lineTo(265-113*Math.cos(a),150-113*Math.sin(a));g.stroke();
  info.textContent=(sync.checked&&!live?'同期データ待ち / ':'')+'幾何学的地平線 '+sample.horizonDeg.toFixed(3)+'° / 相対輝度 '+(visible?100*sample.relativeY:0).toFixed(2)+'%'+(visible?'':' / 地球に遮蔽');
 }
 sync.onchange=()=>{live=null;render(true);};bg.onchange=()=>render(true);
 return {render};
}
