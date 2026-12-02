import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {nativeFiles,worker} from '../scripts/pwa.mjs';

const root=fileURLToPath(new URL('..',import.meta.url));

test('worker precaches course + icon assets, serves offline navigation, and retires old shells',async()=>{
 const code=await worker(root,await nativeFiles(root));
 const callbacks={},deleted=[],cache=new Map(); let installed=false,claimed=false;
 const cachedPrefix='wordwild-shell-old';
 const env={URL,self:{location:{origin:'https://wordwild.example'},addEventListener:(type,handler)=>callbacks[type]=handler,skipWaiting(){installed=true;},clients:{claim(){claimed=true;}}},
  caches:{async open(){return {addAll:async names=>{for(const name of names)cache.set(name,await readFile(new URL(`..${name}`,import.meta.url),'utf8'));},match:async key=>cache.get(key)};},keys:async()=>[cachedPrefix,'other-app'],delete:async key=>deleted.push(key)},fetch:async()=>{throw new Error('Offline');}};
 runInNewContext(code,env);
 let promise;callbacks.install({waitUntil:p=>promise=p});await promise;assert.equal(installed,true);
 assert.ok(cache.has('/src/data/spanish.json'));assert.ok(cache.has('/src/entry.js'));assert.ok(cache.has('/assets/icon-512.png'));
 callbacks.activate({waitUntil:p=>promise=p});await promise;assert.equal(claimed,true);assert.deepEqual(deleted,[cachedPrefix]);
 callbacks.fetch({request:{method:'GET',url:'https://wordwild.example/',mode:'navigate'},respondWith:p=>promise=p});assert.match(await promise,/<title>Wordwild/);
 callbacks.fetch({request:{method:'GET',url:'https://wordwild.example/assets/pip.svg'},respondWith:p=>promise=p});assert.match(await promise,/<svg/);
});

test('install manifest references valid app and maskable icons',async()=>{
 const manifest=JSON.parse(await readFile(new URL('../manifest.webmanifest',import.meta.url)));
 assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'/#/learn');
 for(const icon of manifest.icons){const png=await readFile(new URL(`..${icon.src}`,import.meta.url));const size=Number(icon.sizes.split('x')[0]);assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);}
});
