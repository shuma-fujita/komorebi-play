import assert from 'node:assert/strict';
import {restorePlaySettings,savePlaySettings,TEST_SETTINGS_KEY} from '../komorebi3d/play-settings.js';
const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
const defaults={worldId:'forest',renderMode:'B',screens:{A:{map:'old',engine:'A'},B:{map:'new',engine:'A'}},mapVisible:false,npcCount:1,npcRenderLimit:65,npcRenderDistance:70};
assert.deepEqual(restorePlaySettings(defaults,storage),defaults);
const changed={...structuredClone(defaults),worldId:'matsudo',renderMode:'compare',mapVisible:true,npcCount:1000,npcRenderLimit:90,npcRenderDistance:100};changed.screens.B.engine='B';
assert(savePlaySettings(changed,storage));assert.deepEqual(restorePlaySettings(defaults,storage),changed);assert.deepEqual([...map.keys()],[TEST_SETTINGS_KEY]);
map.set('komorebi3d-last-world-dev','free');map.delete(TEST_SETTINGS_KEY);assert.deepEqual(restorePlaySettings(defaults,storage),defaults);assert.equal(map.get('komorebi3d-last-world-dev'),'free');
map.set(TEST_SETTINGS_KEY,'broken');assert.deepEqual(restorePlaySettings(defaults,storage),defaults);
console.log('Play unified settings PASS');

const {UNIVERSE_DEFAULTS}=await import('../komorebi3d/universe-panel.js');
const {restoreUniverseSettings,saveUniverseSettings}=await import('../komorebi3d/universe-settings.js');
assert.equal(UNIVERSE_DEFAULTS.moonGain,1);
assert.equal(restoreUniverseSettings(UNIVERSE_DEFAULTS,storage).moonGain,1);
saveUniverseSettings({...UNIVERSE_DEFAULTS,moonGain:100000},storage);
assert.equal(restoreUniverseSettings(UNIVERSE_DEFAULTS,storage).moonGain,100000);
