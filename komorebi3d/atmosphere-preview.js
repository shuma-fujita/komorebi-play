// Mock-only physical-coordinate preview. No game settings, clock writes or renderer startup.
import {loadSkyFusionData,fusedSkyDisplay,skyFusionFrame,skyFusionAmbient} from 'https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@7270ed3144f5e687e8c2713780fdd4704e59d76e/engine/graphics/renderer/SkyFusion.js';
let fusionData=null;
const fusionReady=loadSkyFusionData().then(data=>{fusionData=data;return true;}).catch(error=>{console.warn('Sky fusion unavailable',error);return false;});
export async function prepareFusionFrame(){return await fusionReady?sun=>skyFusionFrame(fusionData,sun):null;}
export async function prepareSkyAmbient(){return await fusionReady?sun=>skyFusionAmbient(fusionData,sun):null;}
const RAD=Math.PI/180,NS='http://www.w3.org/2000/svg';
export function sampleSkyPreview(solarElevation,viewElevation,relativeAzimuth){
 const s=solarElevation*RAD,e=viewElevation*RAD,a=relativeAzimuth*RAD;
 const sun=[0,Math.sin(s),-Math.cos(s)],view=[Math.cos(e)*Math.sin(a),Math.sin(e),-Math.cos(e)*Math.cos(a)];
 return '#'+fusedSkyDisplay(fusionData,solarElevation,viewElevation,relativeAzimuth).map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
}
export function mountSkyPreview(doc,root,{halfCircle=false}={}){
 root.style.gap='3px';
 const make=(tag,attrs={},text)=>{const el=doc.createElement(tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el;};
 const svg=(tag,attrs={},text)=>{const el=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el;};
 let azimuth=0,angle=0,elevation=0,height=0,dirty=true,side=1;
 fusionReady.then(()=>{dirty=true;render();});
 root.append(make('strong',{style:'font-size:13px'},'大気の色分布'));
 const preview=make('div',{style:halfCircle?'display:flex;align-items:center;gap:0;width:100%;max-width:380px;align-self:center;flex-shrink:0':'position:relative;width:100%;max-width:380px;align-self:center;flex-shrink:0'});
 const figure=svg('svg',{viewBox:halfCircle?'0 -21 237 308':'0 -23 210 192',role:'img','aria-label':'太陽と自機の視線の関係',style:halfCircle?'display:block;width:60%;min-width:0;height:auto;pointer-events:none':'position:absolute;top:0;right:0;width:27%;height:auto;pointer-events:none'});
 const controls=make('div',{style:'display:flex;gap:4px'});
 const buttons=[0,90,180].map(a=>{const b=make('button',{type:'button',style:'flex:1;min-width:0;padding:3px 2px;border:1px solid #40594a;border-radius:7px;color:inherit;font:inherit'},a+'°');controls.append(b);b.onclick=()=>{az.set(a);};return b;});
 const range=(label,min,max,step,value,unit,onChange)=>{
  const wrap=make('label',{style:'display:grid;gap:0;min-width:0;font-size:12px'}),head=make('span',{style:'display:flex;justify-content:space-between'}),out=make('output'),input=make('input',{type:'range',min,max,step,value,'aria-label':label,style:'width:100%;min-width:0;height:24px;margin:0;accent-color:#729d7d;touch-action:pan-y'});
  head.append(make('span',{},label),out);wrap.append(head,input);root.append(wrap);
  const set=(v,notify=true)=>{input.value=String(v);const n=Number(input.value);out.textContent=n.toLocaleString('ja-JP')+unit;if(notify)onChange(n);};
  input.oninput=()=>set(Number(input.value));out.textContent=value+unit;return {set};
 };
 let az;
 const chart=svg('svg',{viewBox:halfCircle?'10 0 158 276':'0 0 380 322',role:'img','aria-label':'太陽仰角と視線仰角による空の色分布',style:halfCircle?'display:block;width:40%;min-width:0;height:auto;touch-action:none':'display:block;width:100%;height:auto;touch-action:none'});
 const cells=svg('g'),guide=svg('g'),hand=svg('g');chart.append(cells,guide,hand);preview.append(chart,figure);root.append(preview);
 const cx=halfCircle?154:170,cy=halfCircle?135:161,Rmax=halfCircle?112:132;
 const theta=d=>halfCircle?(90-d)*RAD:side*(d+90)*RAD,point=(r,a)=>[cx+(halfCircle?-1:1)*r*Math.sin(a),cy-r*Math.cos(a)],p=(r,a)=>point(r,a).join(' ');
 for(const r of [Rmax/3,Rmax*2/3,Rmax]){
  const attrs={fill:'none',stroke:'#92a79a','stroke-opacity':'.6','stroke-dasharray':'3 3','stroke-width':'.7'};
  guide.append(halfCircle?svg('path',{...attrs,d:'M'+p(r,0)+' A'+r+' '+r+' 0 0 0 '+p(r,Math.PI)}):svg('circle',{...attrs,cx,cy,r}));
 }
 if(halfCircle)guide.append(svg('line',{x1:cx,y1:cy-Rmax,x2:cx,y2:cy+Rmax,stroke:'#819b88','stroke-width':'.7'}));
 for(let d=0;d<(halfCircle?181:360);d+=15){const a=d*RAD,[x1,y1]=point(Rmax+2,a),[x2,y2]=point(Rmax+8,a);guide.append(svg('line',{x1,y1,x2,y2,stroke:'#819b88'}));if(d%45===0){const [x,y]=point(Rmax+18,a),v=halfCircle?90-d:Math.min(d,360-d)-90;guide.append(svg('text',{x,y:y+3,fill:'#a7bbae','font-size':'10','text-anchor':'middle'},(v>0?'+':'')+v+'°'));}}
 const line=svg('line',{x1:cx,y1:cy,stroke:'#eac36d','stroke-width':1.5}),marker=svg('circle',{r:4,fill:'#69b9ff',stroke:'#fff','stroke-width':1.2});hand.append(line,marker);
 if(!halfCircle)chart.append(svg('text',{x:170,y:313,fill:'#a7bbae','font-size':12,'text-anchor':'middle'},'円周：太陽仰角'));
 const legend=make('div',{style:'display:flex;justify-content:space-between;color:#a7bbae;font-size:11px'});legend.append(make('span',{},'中心：地平線 0°'),make('span',{},'外周：天頂 90°'));if(halfCircle)root.append(make('small',{style:'color:#a7bbae;font-size:11px'},'円周：太陽仰角（上 +90°／左 0°／下 −90°）'));root.append(legend);
 const updateHand=()=>{const [x,y]=point(Rmax+6,theta(angle)),[mx,my]=point(Rmax*elevation/90,theta(angle));line.setAttribute('x2',x);line.setAttribute('y2',y);marker.setAttribute('cx',mx);marker.setAttribute('cy',my);renderFigure();};
 function renderFigure(){
  const a=azimuth*RAD,e=elevation*RAD,t=angle*RAD;
  const originX=halfCircle?153:100,sunRadius=halfCircle?138:70;
  const humanScale=halfCircle?.25:1,eyeY=133-62*humanScale;
  const yaw=(x,y,z)=>[x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a)];
  const rotate=(x,y,z)=>yaw(x,y*Math.cos(e)+z*Math.sin(e),z*Math.cos(e)-y*Math.sin(e));
  // Level orthographic camera for the mock: horizontal azimuth only, no downward tilt.
  // View from the opposite side along the X axis, perpendicular to the Sun's YZ orbit plane.
  const project=([x,y,z])=>halfCircle?[-z,-y]:[x,-y*.94-z*.342];
  const body=(x,y,z)=>{const p=project(yaw(x,y,z));return (originX+p[0])+' '+(133+p[1]);};
  const face=(x,y,z)=>{const v=rotate(x,y,z),p=project(v);return {x:originX+p[0],y:71+p[1],front:(halfCircle?-v[0]:.94*v[2]-.342*v[1])>0};};
  const d=project(rotate(0,0,1)),sun=project([0,Math.sin(t),Math.cos(t)]),sunOriginY=halfCircle?133:71,sx=originX+sunRadius*sun[0],sy=sunOriginY+sunRadius*sun[1];
  const nodes=[halfCircle?svg('line',{x1:originX-84,y1:133,x2:originX+84,y2:133,stroke:'#789783','stroke-dasharray':'3 4'}):svg('ellipse',{cx:100,cy:133,rx:84,ry:27,fill:'#20382a',stroke:'#789783','stroke-dasharray':'3 4'}),...(!halfCircle?[svg('path',{d:'M16 133H184 M100 106V160',stroke:'#789783','stroke-opacity':'.4','stroke-dasharray':'3 4'})]:[]),svg('line',{x1:originX,y1:sunOriginY,x2:sx,y2:sy,stroke:'#eac36d','stroke-dasharray':'3 3'})];
  const sg=svg('g',{transform:'translate('+sx+' '+sy+')',stroke:'#eac36d',fill:'none','stroke-width':1.5,'stroke-linecap':'round'});sg.append(svg('circle',{r:6}));for(let i=0;i<8;i++){const q=i*Math.PI/4;sg.append(svg('line',{x1:9*Math.cos(q),y1:9*Math.sin(q),x2:13*Math.cos(q),y2:13*Math.sin(q)}));}nodes.push(sg);
  const bg=svg('g',{stroke:'#d5e5d8','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'});
  bg.append(svg('path',{d:'M'+body(0,51,0)+' L'+body(0,23,0)}));
  for(const side of [-1,1]){bg.append(svg('path',{d:'M'+body(0,23,0)+' L'+body(side*9,0,0)+' L'+body(side*9,0,8)}),svg('path',{d:'M'+body(0,46,0)+' L'+body(side*10,41,0)+' L'+body(side*14,32,2)}));}
  bg.append(svg('circle',{cx:originX,cy:71,r:14,fill:'#b9cec0','fill-opacity':'.06','stroke-width':1.3}));
  if(halfCircle){bg.setAttribute('transform','translate('+originX+' 133) scale('+humanScale+') translate('+(-originX)+' -133)');for(const child of bg.children)child.setAttribute('vector-effect','non-scaling-stroke');bg.setAttribute('stroke-width','1.2');bg.lastElementChild.setAttribute('stroke-width','1');}nodes.push(bg);
  if(!halfCircle){
  for(const side of [-1,1]){const p=face(side*4.5,2.8,12.95);nodes.push(svg('circle',{cx:p.x,cy:p.y,r:1.5,fill:p.front?'#d5e5d8':'none',stroke:'#d5e5d8',opacity:p.front?1:.35}));}
  const mouth=Array.from({length:13},(_,i)=>{const x=(i-6)*.48,y=-5+.8*(x/3)**2,p=face(x,y,Math.sqrt(196-x*x-y*y));return (i?'L':'M')+p.x+' '+p.y;}).join(' '),front=face(0,-5,13.07).front;
  nodes.push(svg('path',{d:mouth,stroke:'#d5e5d8','stroke-width':1.3,fill:'none','stroke-linecap':'round',opacity:front?1:.35,'stroke-dasharray':front?'none':'1 2'}));
  }
  const l=Math.hypot(...d),g=svg('g',{transform:'translate('+originX+' '+eyeY+') rotate('+Math.atan2(d[1],d[0])/RAD+')',stroke:'#69b9ff','stroke-width':2,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'});
  if(l>.1)g.append(svg('path',{d:'M'+(halfCircle?4:15)*l+' 0 H'+80*l+' M'+(80*l-5)+' -4 L'+80*l+' 0 L'+(80*l-5)+' 4'}));else g.append(svg('circle',{r:3,fill:'#69b9ff'}));nodes.push(g);
  nodes.push(svg('path',{d:Array.from({length:37},(_,i)=>{const q=a*i/36,p=project([54*Math.sin(q),0,54*Math.cos(q)]);return (i?'L':'M')+(originX+p[0])+' '+(133+p[1]);}).join(' '),stroke:'#69cfa0','stroke-width':2,fill:'none'}));figure.replaceChildren(...nodes);
 }
 const solarRange=range('太陽仰角',-90,90,.1,angle,'°',v=>{angle=v;updateHand();});
 const viewRange=range('視線仰角（上下）',0,90,1,elevation,'°',v=>{elevation=v;updateHand();});
 // Polar chart coordinates use the same physical values as the sliders.
 let drag=null;
 function pointerPosition(event){
  const matrix=chart.getScreenCTM();if(!matrix)return null;
  const p=chart.createSVGPoint();p.x=event.clientX;p.y=event.clientY;
  return p.matrixTransform(matrix.inverse());
 }
 function selectPoint(p){
  const x=halfCircle?Math.max(0,cx-p.x):p.x-cx,y=p.y-cy,r=Math.hypot(x,y);
  elevation=Math.round(Math.min(Rmax,r)/Rmax*90);
  if(r>2){side=x<0?-1:1;const d=Math.atan2(Math.abs(x),-y)/RAD;angle=Math.round((halfCircle?90-d:d-90)*10)/10;}
  solarRange.set(angle,false);viewRange.set(elevation,false);updateHand();
 }
 chart.addEventListener('pointerdown',event=>{
  if(drag!==null||event.button!==0)return;
  const p=pointerPosition(event);if(!p||(halfCircle&&p.x>cx+3)||Math.hypot(p.x-cx,p.y-cy)>Rmax+6)return;
  event.preventDefault();drag=event.pointerId;chart.setPointerCapture(drag);selectPoint(p);
 });
 chart.addEventListener('pointermove',event=>{if(event.pointerId!==drag)return;const p=pointerPosition(event);if(p)selectPoint(p);});
 const endDrag=event=>{if(event.pointerId===drag)drag=null;};
 for(const type of ['pointerup','pointercancel','lostpointercapture'])chart.addEventListener(type,endDrag);

 az=range('相対方位角（左右）',0,180,1,azimuth,'°',v=>{azimuth=v;dirty=true;render();});
 if(!halfCircle){root.append(controls);
 range('観測高度',0,100000,100,height,' m',v=>{height=v;});}
 root.append(make('small',{style:'color:#a7bbae;line-height:1.5'},'グラフをタッチ・ドラッグして太陽と視線の上下を操作できます。融合試作版は観測高度0m固定。太陽・月の円盤と霧を除く。ゲーム内の時刻・描画には影響しません。'));
 function render(){
  buttons.forEach((b,i)=>{const selected=[0,90,180][i]===azimuth;b.style.background=selected?'#34563e':'#1b2c21';b.setAttribute('aria-pressed',String(selected));});updateHand();
  if(!dirty)return;
  const fragment=doc.createDocumentFragment();
  for(let i=0;i<(halfCircle?60:120);i++)for(let k=0;k<24;k++){
   const a=i*3*RAD,b=Math.min(halfCircle?60:120,i+1.02)*3*RAD,r=k*Rmax/24,R=(k+1)*Rmax/24;
   const color=sampleSkyPreview(halfCircle?90-(i+.5)*3:Math.min((i+.5)*3,360-(i+.5)*3)-90,(k+.5)*90/24,azimuth);
   fragment.append(svg('path',{d:'M'+p(r,a)+' L'+p(R,a)+' A'+R+' '+R+' 0 0 '+(halfCircle?0:1)+' '+p(R,b)+' L'+p(r,b)+' A'+r+' '+r+' 0 0 '+(halfCircle?1:0)+' '+p(r,a)+'Z',fill:color,stroke:color,'stroke-width':'.35'}));
  }
  cells.replaceChildren(fragment);dirty=false;
 }
 return {render};
}

 // Selected solar elevation / azimuth slice. Angles on the diagram are actual elevations,
 // not a radial encoding of a second parameter. The Sun symbol is an elevation reference
 // when the selected sky slice has a nonzero relative azimuth.
export function mountDirectionalSkyPreview(doc,root){
 root.style.gap='3px';
 const make=(tag,attrs={},text)=>{const el=doc.createElement(tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el;};
 const svg=(tag,attrs={},text)=>{const el=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el;};
 let solar=0,view=0,azimuth=0;
 const cx=155,cy=145,R=112,SR=126;
 const point=(r,e)=>[cx-r*Math.cos(e*RAD),cy-r*Math.sin(e*RAD)],p=(r,e)=>point(r,e).join(' ');
 root.append(make('strong',{style:'font-size:13px'},'大気の色分布'));
 const chart=svg('svg',{viewBox:'0 0 190 290',role:'img','aria-label':'選択した太陽仰角と相対方位角における視線方向の空の色',style:'display:block;width:100%;max-width:190px;height:auto;align-self:center;flex-shrink:0;touch-action:none'});
 const cells=svg('g'),guide=svg('g'),sun=svg('g'),gaze=svg('g');chart.append(cells,guide,sun,gaze);root.append(chart);
 guide.append(svg('path',{d:'M'+p(SR,90)+' A'+SR+' '+SR+' 0 0 0 '+p(SR,-90),fill:'none',stroke:'#819b88','stroke-dasharray':'3 3','stroke-width':'.7'}));
 guide.append(svg('line',{x1:cx-R-5,y1:cy,x2:cx+8,y2:cy,stroke:'#92a79a','stroke-width':'.8'}),svg('line',{x1:cx,y1:cy-R,x2:cx,y2:cy+R,stroke:'#92a79a','stroke-opacity':'.6','stroke-width':'.8'}));
 for(const e of [-90,-45,0,45,90]){
  const [x1,y1]=point(SR+2,e),[x2,y2]=point(SR+6,e),[x,y]=point(SR+12,e);
  guide.append(svg('line',{x1,y1,x2,y2,stroke:'#819b88'}),svg('text',{x,y:y+3,fill:'#a7bbae','font-size':'10','text-anchor':'middle'},(e>0?'+':'')+e+'°'));
 }
 const sunLine=svg('line',{x1:cx,y1:cy,stroke:'#eac36d','stroke-width':1.5,'stroke-dasharray':'4 3'});
 const sunIcon=svg('g',{stroke:'#eac36d',fill:'none','stroke-width':1.4,'stroke-linecap':'round'});
 sunIcon.append(svg('circle',{r:5,fill:'#eac36d','fill-opacity':'.3'}));
 for(let i=0;i<8;i++){const t=i*Math.PI/4;sunIcon.append(svg('line',{x1:7*Math.cos(t),y1:7*Math.sin(t),x2:10*Math.cos(t),y2:10*Math.sin(t)}));}
 sun.append(sunLine,sunIcon);
 const arrow=svg('path',{stroke:'#69b9ff','stroke-width':2.4,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'});
 gaze.append(arrow,svg('circle',{cx,cy,r:3,fill:'#69b9ff',stroke:'#fff','stroke-width':'.8'}));
 const info=make('small',{style:'color:#a7bbae;line-height:1.5'});
 root.append(info);
 const range=(label,min,max,step,value,color,onChange)=>{
  const wrap=make('label',{style:'display:grid;gap:0;min-width:0;font-size:12px'}),head=make('span',{style:'display:flex;justify-content:space-between'}),out=make('output'),input=make('input',{type:'range',min,max,step,value,'aria-label':label,style:'width:100%;min-width:0;height:24px;margin:0;accent-color:'+color+';touch-action:pan-y'});
  head.append(make('span',{},label),out);wrap.append(head,input);root.append(wrap);
  const set=(v,notify=true)=>{input.value=String(v);const n=Number(input.value);out.textContent=n.toLocaleString('ja-JP')+'°';if(notify)onChange(n);};
  input.oninput=()=>set(Number(input.value));set(value,false);return {set};
 };
 const solarRange=range('太陽仰角',-90,90,.1,solar,'#eac36d',v=>{solar=v;renderColors();update();});
 const viewRange=range('視線仰角（上下）',0,90,1,view,'#69b9ff',v=>{view=v;update();});
 range('相対方位角（左右）',0,180,1,azimuth,'#729d7d',v=>{azimuth=v;renderColors();update();});
 root.append(make('small',{style:'color:#a7bbae;line-height:1.5'},'色は選択中の太陽仰角・相対方位角における空の色です。空をドラッグすると視線、太陽マークをドラッグすると太陽仰角を変更できます。観測高度0m固定。太陽・月の円盤と霧を除く。ゲーム内の時刻・描画には影響しません。'));
 function update(){
  const [sx,sy]=point(SR,solar),[vx,vy]=point(R,view),[bx,by]=point(R-8,view),dx=5*Math.sin(view*RAD),dy=-5*Math.cos(view*RAD);
  sunLine.setAttribute('x2',sx);sunLine.setAttribute('y2',sy);sunIcon.setAttribute('transform','translate('+sx+' '+sy+')');
  arrow.setAttribute('d','M'+cx+' '+cy+' L'+vx+' '+vy+' M'+(bx+dx)+' '+(by+dy)+' L'+vx+' '+vy+' L'+(bx-dx)+' '+(by-dy));
  info.textContent=azimuth===0?'黄：太陽方向　青：視線方向（同じ方位）':'黄：太陽の仰角の目印（別方位）　青：選択した方位の視線';
 }
 const sectors=[];
 for(let i=0;i<90;i++){
  const a=i,b=i+1;
  const el=svg('path',{d:'M'+cx+' '+cy+' L'+p(R,a)+' A'+R+' '+R+' 0 0 1 '+p(R,b)+' Z',fill:'#000',stroke:'#000','stroke-width':'.45'});
  cells.append(el);sectors.push(el);
 }
 function renderColors(){for(let i=0;i<sectors.length;i++){const color=sampleSkyPreview(solar,i+.5,azimuth);sectors[i].setAttribute('fill',color);sectors[i].setAttribute('stroke',color);}}
 let drag=null,mode=null;
 function pointer(event){const m=chart.getScreenCTM();if(!m)return null;const q=chart.createSVGPoint();q.x=event.clientX;q.y=event.clientY;return q.matrixTransform(m.inverse());}
 function select(q){const x=Math.max(0,cx-q.x),y=cy-q.y;if(Math.hypot(x,y)<2)return;const e=Math.atan2(y,x)/RAD;if(mode==='sun'){solarRange.set(Math.round(e*10)/10);}else{viewRange.set(Math.round(Math.max(0,Math.min(90,e))));}}
 chart.addEventListener('pointerdown',event=>{
  if(drag!==null||event.button!==0)return;const q=pointer(event);if(!q)return;
  const [sx,sy]=point(SR,solar),r=Math.hypot(q.x-cx,q.y-cy);
  if(Math.hypot(q.x-sx,q.y-sy)<=14)mode='sun';
  else if(q.x<=cx+3&&q.y<=cy+3&&r<=R+3)mode='view';
  else return;
  event.preventDefault();drag=event.pointerId;chart.setPointerCapture(drag);select(q);
 });
 chart.addEventListener('pointermove',event=>{if(event.pointerId!==drag)return;const q=pointer(event);if(q)select(q);});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])chart.addEventListener(type,event=>{if(event.pointerId===drag){drag=null;mode=null;}});
 function render(){renderColors();update();}
 fusionReady.then(render);render();
 return {render};
}

// Sky globe mock. Viewer heading remains fixed; the celestial world rotates about Y.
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
