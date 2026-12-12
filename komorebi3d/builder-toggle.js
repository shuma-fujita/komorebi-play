import {engineIcon} from './engine-icons.js';
// Shared appearance for the approved mock and the future runtime connection.
export function mountBuilderToggle(surface,{onToggle}){
 const button=surface.ownerDocument.createElement('button');
 button.type='button';button.id='builder-toggle';button.setAttribute('aria-label','Builder編集機能');
 button.style.cssText='position:absolute;top:0;left:0;z-index:5;width:44px;height:44px;min-width:44px;min-height:44px;display:grid;place-items:center;box-sizing:border-box;padding:0;margin:0;border:0;background:transparent;box-shadow:none;cursor:pointer;touch-action:manipulation';
 button.innerHTML=engineIcon('hammer','currentColor',28);
 const setState=({enabled=false,busy=false}={})=>{
  button.style.color=enabled?'#D99A35':'#777777';
  button.setAttribute('aria-pressed',String(enabled));button.setAttribute('aria-busy',String(busy));button.disabled=busy;
 };
 const stop=event=>event.stopPropagation();
 const click=event=>{event.stopPropagation();onToggle();};
 button.addEventListener('pointerdown',stop);button.addEventListener('pointerup',stop);button.addEventListener('click',click);
 surface.appendChild(button);setState();
 return {setState,dispose(){button.removeEventListener('pointerdown',stop);button.removeEventListener('pointerup',stop);button.removeEventListener('click',click);button.remove();}};
}
