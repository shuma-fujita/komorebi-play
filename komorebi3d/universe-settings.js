// Play-only celestial UI settings; never clear unrelated storage.
export const UNIVERSE_SETTINGS_KEY='komorebi-play-universe-settings-v1';
export function restoreUniverseSettings(defaults,storage){
 const state={...defaults};
 try{
  const saved=JSON.parse((storage??globalThis.localStorage).getItem(UNIVERSE_SETTINGS_KEY)||'null');
  if(!saved||typeof saved!=='object')return state;
  if(typeof saved.guides==='boolean')state.guides=saved.guides;
  for(const [key,min,max] of [['sunHalo',0,10],['moonGain',1,200000],['starGain',0,10],['diffuseGain',0,10]])if(Number.isFinite(saved[key])&&saved[key]>=min&&saved[key]<=max)state[key]=saved[key];
 }catch{}
 return state;
}
export function saveUniverseSettings(settings,storage){
 try{const {guides,sunHalo,moonGain,starGain,diffuseGain}=settings;(storage??globalThis.localStorage).setItem(UNIVERSE_SETTINGS_KEY,JSON.stringify({guides,sunHalo,moonGain,starGain,diffuseGain}));return true;}catch{return false;}
}
