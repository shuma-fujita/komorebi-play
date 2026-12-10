import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
const engine='https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@1e8f95fcbc4238f693f27ad85a182c8270c7a17d/';
const world='https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@1491f6b04e73250f3eaaedd77baa56f0fdef1b1a/';
const loader=resolve('scripts/local-deps.mjs');
for(const f of readdirSync('komorebi3d').filter(x=>x.endsWith('.js'))){
 const path=join('komorebi3d',f),code=readFileSync(path,'utf8');
 const check=spawnSync(process.execPath,['--input-type=module','--check'],{input:code,encoding:'utf8'});
 assert.equal(check.status,0,path+' '+check.stderr);
 for(const m of code.matchAll(/(?:from\s*|import\s*)['"]([^'"]+)['"]/g)){
  const spec=m[1].split('?')[0];
  const dest=spec.startsWith(engine)?join('.engine-ci',spec.slice(engine.length)):spec.startsWith(world)?join('.world-ci',spec.slice(world.length)):spec.startsWith('.')?resolve(dirname(path),spec):null;
  assert(dest&&existsSync(dest),path+' missing or unpinned import '+spec);
 }
}
const child=spawnSync(process.execPath,['--experimental-default-type=module','--experimental-loader',loader,'scripts/test-play.mjs'],{stdio:'inherit'});
assert.equal(child.status,0);

const storageCheck=spawnSync(process.execPath,['--experimental-default-type=module','scripts/test-play-settings.mjs'],{stdio:'inherit'});
assert.equal(storageCheck.status,0);
