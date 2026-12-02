import {cp, mkdir, rm, writeFile} from 'node:fs/promises';
import {resolve,relative,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {nativeFiles,worker} from './pwa.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),dist=resolve(root,'dist');
const files=await nativeFiles(root);await rm(dist,{force:true,recursive:true});
await Promise.all(files.map(async item=>{const dest=resolve(dist,relative(root,item));await mkdir(dirname(dest),{recursive:true});await cp(item,dest);}));
await writeFile(resolve(dist,'sw.js'),await worker(root,files));
console.log(`Built ${files.length} files and the offline worker in dist/.`);
