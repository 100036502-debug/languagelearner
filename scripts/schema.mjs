// Source for the generated Draft 2020-12 schema. Keep in sync with src/models.ts.
import {writeFile} from 'node:fs/promises';
const text={type:'string',minLength:1,pattern:'\\S'},id={type:'string',pattern:'^[a-z0-9]+(?:-[a-z0-9]+)*$'},nil={type:['string','null']};
const ref=name=>({$ref:`#/$defs/${name}`});
const list=(items,minItems=1,maxItems)=>({type:'array',minItems,...(maxItems?{maxItems}:{}),items});
const obj=(properties,optional=[])=>({type:'object',required:Object.keys(properties).filter(k=>!optional.includes(k)),properties,additionalProperties:false});
const ex=(type,fields={},optional=[])=>obj({id,type:{const:type},wordIds:list(id),prompt:text,answers:list(text),explanation:text,image:nil,...fields},['image',...optional]);
const opts={options:list(text,2,6)},spoken={audioText:text},tiles={tiles:list(text,2,15)};
const schema={
 $schema:'https://json-schema.org/draft/2020-12/schema',$id:'https://wordwild.example/schemas/course.schema.json',title:'Wordwild Course',...obj({id,sourceLanguage:text,targetLanguage:text,locale:text,direction:{enum:['ltr','rtl']},words:list(ref('Word')),units:list(ref('Unit'))}),
 $defs:{
  Word:obj({id,target:text,source:text,alternates:list(text,0),image:nil,audio:nil,romanization:text,tags:list(id),partOfSpeech:text},['romanization']),
  Unit:obj({id,title:text,description:text,boss:text,icon:text,skills:list(ref('Skill'))}),
  Skill:obj({id,title:text,local:text,description:text,tips:list(ref('Tip')),lessons:list(ref('Lesson'),1,5)}),
  Lesson:obj({id,title:text,wordIds:list(id),exercises:list(ref('Exercise'),10,15)}),
  Tip:obj({text,target:text,source:text,romanization:text},['romanization']),
  Exercise:{oneOf:[ex('choice',opts),ex('typing'),ex('bank',tiles),ex('listening',{...spoken,...opts},['options']),ex('speaking',spoken),ex('match',{pairs:list(obj({a:text,b:text}),2,6)}),ex('blank',opts),ex('picture',opts),ex('hearbank',{...spoken,...tiles}),ex('story',{...opts,lines:list(obj({speaker:text,text}),4,6)})]},
 }
};
await writeFile(new URL('../src/data/course.schema.json',import.meta.url),JSON.stringify(schema,null,2)+'\n');
