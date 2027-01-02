import {engineIcon} from './engine-icons.js?v=hammer-v1';
// Approved eight-spoke indicator, matching the hammer's 28px footprint.
const spinnerOpacity=[1,.18,.24,.32,.42,.55,.7,.85];
const spinner='<svg aria-hidden="true" width="28" height="28" viewBox="0 0 32 32" data-builder-spinner style="display:block;pointer-events:none;flex:none;animation:builder-spinner-spin .8s steps(8) infinite"><g stroke="currentColor" stroke-width="3.5" stroke-linecap="round">'+spinnerOpacity.map((opacity,i)=>'<path d="M16 3v7" transform="rotate('+i*45+' 16 16)" opacity="'+opacity+'"/>').join('')+'</g></svg>';
// Game-only control for the optional Builder connection.
export function mountBuilderToggle(surface,{onToggle}){
 const button=surface.ownerDocument.createElement('button');
 button.type='button';button.id='builder-toggle';button.setAttribute('aria-label','Builder編集機能');
 button.style.cssText='position:absolute;top:18px;left:0;z-index:5;width:44px;height:44px;min-width:44px;min-height:44px;display:grid;place-items:center;box-sizing:border-box;padding:0;margin:0;border:0;background:transparent;box-shadow:none;cursor:pointer;touch-action:manipulation';
 let showingBusy=null,hidden=false,busy=false;
 const syncInteraction=()=>{button.style.display=hidden?'none':'grid';button.disabled=hidden||busy;};
 const setVisible=value=>{hidden=!value;syncInteraction();};
 const setState=({enabled=false,busy:nextBusy=false}={})=>{
  busy=nextBusy;
  button.style.color=enabled||busy?'#D99A35':'#777777';
  if(showingBusy!==busy){button.innerHTML=busy?spinner:engineIcon('hammer','currentColor',28);showingBusy=busy;}
  button.setAttribute('aria-label',busy?'Builder接続中':'Builder編集機能');
  button.setAttribute('aria-pressed',String(enabled));button.setAttribute('aria-busy',String(busy));syncInteraction();
 };
 const stop=event=>event.stopPropagation();
 const click=event=>{event.stopPropagation();if(!button.disabled)onToggle();};
 button.addEventListener('pointerdown',stop);button.addEventListener('pointerup',stop);button.addEventListener('click',click);
 surface.appendChild(button);setState();
 return {setState,setVisible,dispose(){button.removeEventListener('pointerdown',stop);button.removeEventListener('pointerup',stop);button.removeEventListener('click',click);button.remove();}};
}
