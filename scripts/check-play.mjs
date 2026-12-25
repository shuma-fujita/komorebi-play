import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
const engine='https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-engine@017111601ca5a63ab19f97de1f2d9236aa9612ed/';
const world='https://cdn.jsdelivr.net/gh/shuma-fujita/komorebi-world@de4821d779bd950d08dc9d2ada3ad7dd06bd7a47/';
const loader=resolve('scripts/local-deps.mjs');
const imports=code=>[...code.matchAll(/(?<![\w$.'"-])(?:from\s+|import\s*(?:\(\s*)?)['"]([^'"\r\n]+)['"]/g)].map(m=>m[1]);
assert.deepEqual(imports("self.postMessage({stage:'module-import'});\nawait import('https://example.test/worker.js');\nimport {x} from './x.js';"),['https://example.test/worker.js','./x.js']);
const errors=[];
for(const f of readdirSync('komorebi3d').filter(x=>x.endsWith('.js'))){
 const path=join('komorebi3d',f),code=readFileSync(path,'utf8');
 const check=spawnSync(process.execPath,['--input-type=module','--check'],{input:code,encoding:'utf8'});
 assert.equal(check.status,0,path+' '+check.stderr);
 for(const dependency of imports(code)){
  const spec=dependency.split('?')[0];
  const dest=spec.startsWith(engine)?join('.engine-ci',spec.slice(engine.length)):spec.startsWith(world)?join('.world-ci',spec.slice(world.length)):spec.startsWith('.')?resolve(dirname(path),spec):null;
  if(!dest||!existsSync(dest))errors.push(path+' missing or unpinned import '+spec);
 }
}
assert.equal(errors.length,0,errors.join('\n'));
const child=spawnSync(process.execPath,['--experimental-default-type=module','--experimental-loader',loader,'scripts/test-play.mjs'],{stdio:'inherit'});
assert.equal(child.status,0);

const storageCheck=spawnSync(process.execPath,['--experimental-default-type=module','scripts/test-play-settings.mjs'],{stdio:'inherit'});
assert.equal(storageCheck.status,0);

const optionalCheck=spawnSync(process.execPath,['--experimental-default-type=module','scripts/test-optional-connection.mjs'],{stdio:'inherit'});
assert.equal(optionalCheck.status,0);
