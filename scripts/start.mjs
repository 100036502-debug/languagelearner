// Use the full toolchain when installed; preserve an offline, zero-install workflow.
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';
const args=process.argv.slice(2),[mode,...options]=args;
const native=options.includes('--native'),strict=options.includes('--framework');
const extra=options.filter(x=>!['--native','--framework'].includes(x));
let vite;
if(!native){try{for(const p of ['react','react-dom','zustand','framer-motion','@vitejs/plugin-react','@tailwindcss/vite'])import.meta.resolve(p);vite=resolve(dirname(fileURLToPath(import.meta.resolve('vite/package.json'))),'bin/vite.js');}catch{vite=null;}}
if(strict&&!vite){console.error('Install the optional frontend packages with npm install before running the framework build.');process.exit(1);}
const cmd=vite?[vite,...(mode==='build'?['build']:[]),...extra]:[resolve(import.meta.dirname,mode==='build'?'build.mjs':'serve.mjs'),...extra];
const child=spawn(process.execPath,cmd,{stdio:'inherit'});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
child.on('error',()=>process.exitCode=1);
child.on('exit',(code,signal)=>{process.exitCode=signal?1:code??1;});
