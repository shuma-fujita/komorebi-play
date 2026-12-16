import assert from 'node:assert/strict';
import {restorePlaySettings,savePlaySettings,TEST_SETTINGS_KEY} from '../komorebi3d/play-settings.js';
const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
const defaults={worldId:'forest',renderMode:'B',screens:{A:{map:'old',engine:'A'},B:{map:'new',engine:'A'}},mapVisible:false,npcCount:1,npcRenderLimit:65,npcRenderDistance:70};
assert.deepEqual(restorePlaySettings(defaults,storage),defaults);
const changed={...structuredClone(defaults),worldId:'matsudo',renderMode:'compare',mapVisible:true,npcCount:1000,npcRenderLimit:90,npcRenderDistance:100};changed.screens.B.engine='B';
for(const tenantFacades of ['off','logo','all']){
 assert(savePlaySettings({...changed,tenantFacades},storage));
 assert.equal(Object.hasOwn(JSON.parse(map.get(TEST_SETTINGS_KEY)),'tenantFacades'),false);
}assert.deepEqual(restorePlaySettings(defaults,storage),changed);assert.deepEqual([...map.keys()],[TEST_SETTINGS_KEY]);
map.set('komorebi3d-last-world-dev','free');map.delete(TEST_SETTINGS_KEY);assert.deepEqual(restorePlaySettings(defaults,storage),defaults);assert.equal(map.get('komorebi3d-last-world-dev'),'free');
map.set(TEST_SETTINGS_KEY,'broken');assert.deepEqual(restorePlaySettings(defaults,storage),defaults);
for(const tenantFacades of ['off','logo','all']){
 map.set(TEST_SETTINGS_KEY,JSON.stringify({...changed,tenantFacades}));
 assert.equal(Object.hasOwn(restorePlaySettings(defaults,storage),'tenantFacades'),false);
}
console.log('Play unified settings PASS');

const {UNIVERSE_DEFAULTS}=await import('../komorebi3d/universe-panel.js');
const {restoreUniverseSettings,saveUniverseSettings}=await import('../komorebi3d/universe-settings.js');
assert.deepEqual(restoreUniverseSettings(UNIVERSE_DEFAULTS,storage),UNIVERSE_DEFAULTS);
assert.equal(UNIVERSE_DEFAULTS.moonGain,200000);
const changedMoonGain=1;
const changedUniverse={...UNIVERSE_DEFAULTS,moonGain:changedMoonGain};
assert.ok(saveUniverseSettings(changedUniverse,storage));
assert.deepEqual(restoreUniverseSettings(UNIVERSE_DEFAULTS,storage),changedUniverse);
