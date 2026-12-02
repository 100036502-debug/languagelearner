import {readFile} from 'node:fs/promises';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {normalize} from '../src/lib/logic.js';
const courseFile=new URL('../src/data/spanish.json',import.meta.url);
const schema=JSON.parse(await readFile(new URL('../src/data/course.schema.json',import.meta.url),'utf8'));
// Lightweight dependency-free evaluator for the keywords used by our schema.
function verify(def,value,path){
 if(def.$ref) return verify(schema.$defs[def.$ref.split('/').at(-1)],value,path);
 if(def.oneOf){const candidates=def.oneOf.filter(d=>d.properties.type.const===value?.type);return candidates.length===1?verify(candidates[0],value,path):[`${path}: Unknown exercise type`];}
 const type=Array.isArray(value)?'array':value===null?'null':typeof value;
 if('type' in def&&![def.type].flat().includes(type))return [`${path}: Expected ${def.type}`];
 if(def.enum&&!def.enum.includes(value)||Object.hasOwn(def,'const')&&value!==def.const)return [`${path}: Invalid value`];
 if(type==='string'&&(value.length<(def.minLength??0)||def.pattern&&!new RegExp(def.pattern).test(value)))return [`${path}: Invalid text or ID`];
 if(type==='array')return value.length<(def.minItems??0)||value.length>(def.maxItems??Infinity)?[`${path}: Invalid number of items`]:value.flatMap((v,i)=>verify(def.items,v,`${path}[${i}]`));
 if(type==='object'&&def.properties){return [...def.required.filter(k=>!Object.hasOwn(value,k)).map(k=>`${path}.${k}: Required`),...Object.keys(value).flatMap(k=>Object.hasOwn(def.properties,k)?verify(def.properties[k],value[k],`${path}.${k}`):def.additionalProperties===false?[`${path}.${k}: Unexpected field`]:[])];}
 return [];
}
const hasDuplicates=x=>new Set(x).size!==x.length;
export function validateCourse(data){
 const structural=verify(schema,data,'course');if(structural.length)return structural;
 const problems=[];
 const grouped=['unit','skill','lesson','exercise','word'].reduce((all,k)=>({...all,[k]:[]}),{});
 const add=(type,id)=>grouped[type].push(id);
 const wordIds=new Set(data.words.map(w=>w.id));
 const checkRefs=(values,id)=>{if(hasDuplicates(values))problems.push(`${id}: Duplicate word references`); for(const w of values)if(!wordIds.has(w))problems.push(`${id}: Unknown word ${w}`);};
 for(const w of data.words)add('word',w.id);
 for(const u of data.units){add('unit',u.id);for(const s of u.skills){add('skill',s.id);for(const l of s.lessons){add('lesson',l.id);checkRefs(l.wordIds,l.id);for(const x of l.exercises){
  add('exercise',x.id);checkRefs(x.wordIds,x.id);
  const normalizedAnswers=x.answers.map(normalize);if(normalizedAnswers.some(a=>!a))problems.push(`${x.id}: Empty normalized answer`);
  if(x.options){const opt=x.options.map(normalize);if(hasDuplicates(opt))problems.push(`${x.id}: Options not distinct`);if(opt.filter(o=>normalizedAnswers.includes(o)).length!==1)problems.push(`${x.id}: Expected exactly one correct choice`);}
  if(x.tiles&&!normalizedAnswers.some(a=>{const pool=x.tiles.map(normalize);return a.split(' ').every(t=>{const i=pool.indexOf(t);if(i<0)return false;pool.splice(i,1);return true;});}))problems.push(`${x.id}: Answer cannot be built from tiles`);
  if(x.pairs&&(['a','b'].some(col=>hasDuplicates(x.pairs.map(p=>normalize(p[col]))))||!x.answers.includes('matched')))problems.push(`${x.id}: Invalid card pairs`);
 }}}}
 for(const [kind,ids] of Object.entries(grouped))if(hasDuplicates(ids))problems.push(`Duplicate ${kind} IDs: ${[...new Set(ids.filter((s,i)=>ids.indexOf(s)!==i))].join(', ')}`);
 return problems;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 for(const name of process.argv.slice(2).length?process.argv.slice(2):[fileURLToPath(courseFile)]){const data=JSON.parse(await readFile(name,'utf8')),issues=validateCourse(data);if(issues.length){console.error(issues.join('\n'));process.exitCode=1;}else{const skills=data.units.flatMap(u=>u.skills),lessons=skills.flatMap(s=>s.lessons);console.log(`${data.id}: ${data.units.length} units, ${skills.length} skills, ${lessons.length} lessons, ${lessons.flatMap(l=>l.exercises).length} exercises, ${data.words.length} vocabulary entries.`);}}
}
