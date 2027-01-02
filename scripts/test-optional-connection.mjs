import assert from 'node:assert/strict';
import {createOptionalConnection} from '../komorebi3d/optional-connection.js';
import {mountBuilderToggle} from '../komorebi3d/builder-toggle.js';
let loads=0,mounts=0,disposals=0,allow=false,errors=0,resolveLoad;
const states=[];
const controller=createOptionalConnection({load:()=>{loads++;return new Promise(resolve=>{resolveLoad=resolve;});},
 mount(){mounts++;return {dispose(){disposals++;return allow;}};},onState:s=>states.push(s),onError:()=>errors++});
assert.equal(loads,0);assert.deepEqual(controller.state,{enabled:false,busy:false});
const first=controller.enable();assert.equal(first,controller.enable());assert.equal(controller.disable(),false);
await Promise.resolve();assert.equal(loads,1);resolveLoad({});assert(await first);
assert.equal(mounts,1);assert(controller.state.enabled);assert.equal(controller.disable(),false);assert(controller.state.enabled);
allow=true;assert(controller.disable());assert(!controller.state.enabled);
const second=controller.toggle();await Promise.resolve();resolveLoad({});assert(await second);assert.equal(mounts,2);
assert(controller.dispose());assert.equal(await controller.enable(),false);assert.equal(loads,2);assert.equal(disposals,3);
assert.equal(errors,0);
const failed=createOptionalConnection({load:async()=>{throw Error('offline');},mount(){throw Error('unreachable');},onError:()=>errors++});
assert.equal(await failed.enable(),false);assert.deepEqual(failed.state,{enabled:false,busy:false});assert.equal(errors,1);
class Button extends EventTarget{style={};attrs=new Map();setAttribute(k,v){this.attrs.set(k,v);}remove(){this.removed=true;}}
const button=new Button(),surface={ownerDocument:{createElement:()=>button},appendChild:b=>assert.equal(b,button)};
let clicks=0;const ui=mountBuilderToggle(surface,{onToggle:()=>clicks++});
assert.equal(button.style.color,'#777777');assert.equal(button.attrs.get('aria-pressed'),'false');
button.dispatchEvent(new Event('click'));assert.equal(clicks,1);
ui.setState({enabled:true});assert.equal(button.style.color,'#D99A35');assert.equal(button.attrs.get('aria-pressed'),'true');
ui.setState({enabled:false,busy:true});assert(button.disabled);assert.equal(button.style.color,'#D99A35');assert.equal(button.attrs.get('aria-busy'),'true');assert.equal(button.attrs.get('aria-pressed'),'false');assert.equal(button.attrs.get('aria-label'),'Builder接続中');assert.equal((button.innerHTML.match(/<path /g)||[]).length,8);assert(button.innerHTML.includes('rotate(315 16 16)'));assert(button.innerHTML.includes('.8s steps(8) infinite'));button.dispatchEvent(new Event('click'));assert.equal(clicks,1);
ui.setState({enabled:true,busy:false});assert(!button.disabled);assert.equal(button.style.color,'#D99A35');assert(!button.innerHTML.includes('data-builder-spinner'));assert.equal(button.attrs.get('aria-busy'),'false');
ui.setVisible(false);assert.equal(button.style.display,'none');assert(button.disabled);assert.equal(button.attrs.get('aria-pressed'),'true');button.dispatchEvent(new Event('click'));assert.equal(clicks,1);
ui.setState({enabled:true,busy:false});assert(button.disabled);assert.equal(button.style.display,'none');ui.setVisible(true);assert.equal(button.style.display,'grid');assert(!button.disabled);assert.equal(button.style.color,'#D99A35');assert.equal(button.attrs.get('aria-pressed'),'true');
ui.setState({enabled:false,busy:true});ui.setState({enabled:false,busy:false});assert(!button.disabled);assert.equal(button.style.color,'#777777');assert(!button.innerHTML.includes('data-builder-spinner'));ui.dispose();assert(button.removed);button.dispatchEvent(new Event('click'));assert.equal(clicks,1);
console.log('Optional module lazy loading, guarded detach and approved hammer toggle PASS');

import {readFileSync} from 'node:fs';
const gameSource=readFileSync('komorebi3d/play.js','utf8');
const product=readFileSync('komorebi3d/builder-connection.js','utf8');
assert(product.includes('mountBuilderToggle(view.surface'));
assert(product.includes('load:()=>import(pluginUrl)'));
assert(product.includes('onEditing:open=>setPreviewMode(open)'));
assert(product.includes('if(!optional.current)return;'));
assert(!readFileSync('komorebi3d/mock.html','utf8').includes('mountBuilderToggle'));
console.log('Product-only Builder toggle wiring PASS');

import {createConnectionDiagnostics} from '../komorebi3d/connection-diagnostics.js';
const logs=[];const diag=createConnectionDiagnostics(s=>logs.push(s));
diag.reset();diag.record({event:'viewport',side:'B',ready:true,source:'new',tileId:'0_0',buildings:42,labels:19});
diag.record({event:'draw',side:'B',stats:{shown:1,inView:1,inRange:1},hidden:false});
const count=logs.length;diag.record({event:'draw',side:'B',stats:{shown:1,inView:1,inRange:1},hidden:false});assert.equal(logs.length,count);
for(let i=0;i<20;i++)diag.record({event:'down',zone:'camera'});assert.equal(logs.at(-1).split('down camera').length-1,8);assert(logs.at(-1).includes('建物 42'));
assert(button.innerHTML.includes('<path'));assert(!button.innerHTML.includes('undefined'));
console.log('Bounded connection diagnostics and hammer SVG PASS');

assert(product.includes('pickBuilding:(side,x,y,width,height)=>{'));
assert(product.includes('instance?.pickBuildingAt(x,y,width,height)??null'));
// Temporary on-screen diagnostics were intentionally retired; picking remains covered above.
assert(!product.includes("event:'tap-debug'"));
assert(!product.includes('tapTrace')&&!product.includes('diagnosticOutput'));
const bridge=product.slice(product.indexOf('getViewport(side){'),product.indexOf('// The connected module owns editing'));
assert(!bridge.includes('getMapFeatures')&&!bridge.includes('getLabels')&&!bridge.includes('slot.snapshot'));
assert(bridge.includes('if(!state)return null')&&bridge.includes('ready:true,complete:state.ready'));
console.log('Play on-demand building bridge PASS');

const phases=[];let captured;
const broken=createOptionalConnection({load:async()=>({}),mount(){throw new TypeError('mount failure');},onPhase:s=>phases.push(s),onError:(e,phase)=>{captured={message:e.message,phase};}});
assert.equal(await broken.enable(),false);assert.deepEqual(phases,['import-start','import-ok','mount-start','mount-failed']);assert.deepEqual(captured,{message:'mount failure',phase:'mount'});
const importPhases=[];const importBroken=createOptionalConnection({load:async()=>{throw Error('network');},mount(){assert.fail();},onPhase:s=>importPhases.push(s)});assert.equal(await importBroken.enable(),false);assert.deepEqual(importPhases,['import-start','import-failed']);
diag.startAttempt();diag.phase('hammer-tap','ON');diag.phase('error','network');diag.reset();assert(logs.at(-1).includes('error : network'));diag.startAttempt();assert(!logs.at(-1).includes('error : network'));
assert(product.includes("connectionError||"));assert(product.includes("diagnostics.phase('hammer-tap'"));
console.log('Connection phase logging and retained failures PASS');

assert(readFileSync('komorebi3d/dev.html','utf8').includes('@keyframes builder-spinner-spin'));
console.log('Eight-spoke spinner, disabled while connecting, success and failure restoration PASS');

assert(!gameSource.includes('renderIsolatedScene('));
assert(gameSource.includes("returnMode=renderMode;sceneProvider=provider;view.setRenderMode('compare')"));
assert(gameSource.includes('function sync(){\n if(sceneProvider||mapDeferred)return;'));
assert(gameSource.includes('const mode=returnMode;returnMode=null;'));
assert(product.includes('independentPreview:true'));
assert(product.includes('host.setSceneProvider(open?true:null)'));
console.log('Optional editor isolated scene and game restoration wiring PASS');

assert(product.includes('toggle.setVisible(!open)'));
console.log('Hammer hidden during editor session without disconnecting PASS');

assert(!product.includes('preloadLogo:id=>'));
assert.match(product,/https:\/\/shuma-fujita\.github\.io\/komorebi-builder\/komorebi3d\/editor-plugin-host\.js\?v=[\w-]+/);
console.log('Builder owns preview renderer logo resources PASS');

const logoReports=[];const logoDiag=createConnectionDiagnostics(s=>logoReports.push(s));
const sampleLogo={key:'way/1',candidates:['registry:example:horizontal'],applied:[],faces:[],tenants:[{id:2,name:'店舗',level:'0'}]};
logoDiag.record({event:'preview-logos',map:{applied:['registry:example:horizontal'],pending:[],faces:['registry:example:horizontal']},before:sampleLogo,after:sampleLogo,resources:{A:[],B:['registry:example:horizontal']}});
assert(logoReports.at(-1).includes('画像失敗 A: なし / B: registry:example:horizontal'));
logoDiag.record({event:'down'});assert(logoReports.at(-1).includes('プレビューA way/1'));
logoDiag.reset();assert(!logoReports.at(-1).includes('【ロゴ診断】'));

assert(product.includes('applyElementChange,getElementState:'));
assert(product.includes('pendingFor(slot).set(request.type'));
const changeStart=product.indexOf('function applySlotChange('),changeEnd=product.indexOf('const pluginUrl=',changeStart);
const makeChange=new Function('slots','const pendingFor=slot=>slot.pendingChanges;'+product.slice(changeStart,changeEnd)+'\nreturn applyElementChange;');
let calls=0;const slot={source:'new',tileId:'0_0',pendingChanges:new Map(),view:{ready:true,getElementState:()=>({ready:true,tags:{}}),updateElement:r=>{calls++;assert.equal(r.tags.name,'新');return {applied:true};}}};
const req={source:'new',tileId:'0_0',type:'way',id:'1',resolve:()=>({tags:{name:'新'},version:3})};
const change=makeChange({A:{...slot,source:'old'},B:slot});assert.equal(change(req).applied,true);assert.equal(calls,1);slot.view.ready=false;assert.equal(change(req).applied,false);assert.equal(slot.pendingChanges.size,1);

const resumeStart=product.indexOf('function validLoginResume('),resumeEnd=product.indexOf('function restoreLoginFrame(',resumeStart);
const validateResume=new Function(product.slice(resumeStart,resumeEnd)+'\nreturn validLoginResume;')();
const resumeFixture={game:{world:'play',worldId:'matsudo',screen:'B',source:'new',tile:'0_0',renderMode:'B',screens:{A:{map:'old',engine:'A'},B:{map:'new',engine:'A'}},x:1,z:2,altitude:20,yaw:0,pitch:0,zoom:1},editor:{screen:'B',mapSource:'new'}};
assert(validateResume(resumeFixture));assert(!validateResume({...resumeFixture,game:{...resumeFixture.game,world:'builder'}}));assert(!validateResume({...resumeFixture,editor:{screen:'A',mapSource:'old'}}));assert(!validateResume({...resumeFixture,game:{...resumeFixture.game,zoom:0}}));
assert(product.includes("params.has('state')&&(params.has('code')||params.has('error'))"));
console.log('Play OAuth resume state validation PASS');

assert(!/oauth|pluginUrl|Builder表示失敗|builder-diagnostic|pickBuilding|pendingChanges/.test(gameSource));
assert(!product.includes('host.startGame('));assert(!product.includes('host.restoreGameState('));assert(gameSource.includes('preparation=extension?.prepareStartup()??null'));assert(gameSource.includes('}else startGame();'));
console.log('Standalone game and Builder adapter separation PASS');

// Exercise the real startup preparation function with injected callback data.
const prepareSource=product.slice(product.indexOf('function prepareStartup('),product.indexOf('function setPreviewMode('));
function makePreparation(search,resume,enabled=true){
 let loads=0,disables=0;const optional={enable:async()=>{loads++;return enabled;},disable:()=>{disables++;}};
 const factory=new Function('location','optional','validLoginResume','diagnostics','publishRuntimeStatus','initial', 'let restoringLogin=false,loginResume=initial;'+prepareSource+';return prepareStartup;');
 return {prepare:factory({search},optional,validateResume,{phase(){}},()=>{},resume),counts:()=>({loads,disables})};
}
const normal=makePreparation('',null);assert.equal(normal.prepare(),null);assert.deepEqual(normal.counts(),{loads:0,disables:0});
const callback=makePreparation('?state=abc&code=xyz',resumeFixture);assert.deepEqual(await callback.prepare(),resumeFixture.game);assert.deepEqual(callback.counts(),{loads:1,disables:0});
const invalid=makePreparation('?state=abc&code=xyz',null);assert.equal(await invalid.prepare(),null);assert.deepEqual(invalid.counts(),{loads:1,disables:1});
const offline=makePreparation('?state=abc&code=xyz',resumeFixture,false);assert.equal(await offline.prepare(),null);assert.deepEqual(offline.counts(),{loads:1,disables:1});
assert(product.includes('if(restoringLogin){loginResume=module.oauthLoginResume??null;await module.osmProductionOAuthReturn;'));
console.log('Play-owned startup, synchronous normal path and callback fallback PASS');

assert(product.includes('createMeshGeometry,worldPreview,independentPreview:true'));
assert(!product.includes('loadLogoRegistryCatalog('));
assert.match(product,/maps\/editor-world-access\.js/);
const occupantLine=product.match(/getBuildingOccupants:\(side,feature\)=>([^,\n]+)/)?.[1];
assert.ok(occupantLine);
const query=new Function('slots','side','feature','return '+occupantLine);
const selected={osmId:42};const tenants=[{key:'node/1'}];
assert.equal(query({A:{view:{getBuildingOccupants:f=>{assert.equal(f,selected);return tenants;}}}},'A',selected),tenants);
assert.equal(query({},'B',selected),undefined);
console.log('Editor receives host World operations without a second catalog initialization PASS');

const detachedSource=product.slice(product.indexOf('function restoreLoginFrame('),product.indexOf('function prepareStartup('));
const runDetached=new Function('optional','host','diagnostics','publishRuntimeStatus','initial','let restoringLogin=true,loginResume=initial;'+detachedSource+';return restoreLoginFrame;');
for(const ok of [true,false]){
 let attempts=0,mode=null,returned=null;
 const restore=runDetached({current:{restoreDetached(side,editor){attempts++;assert.equal(side,'B');assert.equal(editor,resumeFixture.editor);return ok;}}},{setReturnMode:v=>returned=v,setMode:v=>mode=v},{phase(){}},()=>{},resumeFixture);
 assert.equal(restore(),ok);assert.equal(attempts,1);assert.equal(ok?returned:mode,'B');assert.equal(restore(),false);
}
assert(gameSource.includes('mapDeferred=true;restoreGameState'));
assert(gameSource.includes('if(!sceneProvider)sync();'));
console.log('Detached restoration before map startup and normal fallback PASS');

 // Exercise the actual generic external-scene transition with fake views.
const sceneStart=gameSource.indexOf('function setSceneProvider('),sceneEnd=gameSource.indexOf('function captureGameState(',sceneStart);
const makeSceneTransition=new Function('view','drop','setMode','syncInput','frameRates', 'let sceneProvider=null,renderMode="B",returnMode=null,mapVisible=true;'+gameSource.slice(sceneStart,sceneEnd)+';return {setSceneProvider,releaseMapForNavigation};');
const events=[];
const transition=makeSceneTransition({setRenderMode:mode=>events.push('layout:'+mode),setMapVisible:visible=>events.push('minimap:'+visible)},side=>events.push('release:'+side),mode=>events.push('resume:'+mode),()=>events.push('input'),Object.fromEntries(['A','B'].map(side=>[side,{reset:()=>events.push('reset:'+side)}])));
transition.setSceneProvider(true);transition.setSceneProvider(true);
assert.deepEqual(events,['layout:compare','minimap:false','reset:A','reset:B','input']);
transition.setSceneProvider(null);transition.setSceneProvider(null);
assert.deepEqual(events,['layout:compare','minimap:false','reset:A','reset:B','input','minimap:true','resume:B','input']);
transition.releaseMapForNavigation();assert.deepEqual(events.slice(-2),['release:A','release:B']);
assert(product.includes('releaseMapForNavigation:()=>host.releaseMapForNavigation()'));
console.log('External scene retains maps; navigation explicitly releases both map slots PASS');

assert(product.includes('worldPreview,independentPreview:true,loadLogoRegistryCatalog'));console.log('Shared Registry initialization capability passed to detached editor PASS');

// Editor eligibility follows the visible map, not the selected world name.
const eligibility=product.match(/const editorVisible=side=>([^;]+);/)[1];
const eligible=new Function('visible','slots','side','return '+eligibility);
for(const source of ['mvt','new','old']){
 const slots={B:{view:{getMapViewState:()=>({source,ready:true})}}};
 assert.equal(eligible(side=>side==='B',slots,'B'),true);
 assert.equal(eligible(()=>false,slots,'B'),false);
 assert.equal(eligible(()=>true,slots,'A'),false);
}
assert.equal(eligible(()=>true,{B:{view:{getMapViewState:()=>null}}},'B'),false);
assert(product.includes('isVisible:editorVisible'));
assert(!product.includes('host.isMapWorld'));
assert(!gameSource.includes('isMapWorld:'));
console.log('World-independent editor eligibility PASS');
