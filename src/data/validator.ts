import {z} from 'zod';
import type {Course} from '../models';
const text=z.string().trim().min(1);
const id=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const choices={options:z.array(text).min(2).max(6)};
const speech={audioText:text};
const tiles={tiles:z.array(text).min(2).max(15)};
const base=z.strictObject({id,wordIds:z.array(id).min(1),prompt:text,answers:z.array(text).min(1),explanation:text,image:z.string().nullable().optional()});
export const exerciseSchema=z.discriminatedUnion('type',[
 base.extend({type:z.literal('choice'),...choices}),base.extend({type:z.literal('typing')}),
 base.extend({type:z.literal('bank'),...tiles}),base.extend({type:z.literal('listening'),...speech,options:choices.options.optional()}),
 base.extend({type:z.literal('speaking'),...speech}),base.extend({type:z.literal('match'),pairs:z.array(z.strictObject({a:text,b:text})).min(2).max(6)}),
 base.extend({type:z.literal('blank'),...choices}),base.extend({type:z.literal('picture'),...choices}),
 base.extend({type:z.literal('hearbank'),...speech,...tiles}),
 base.extend({type:z.literal('story'),...choices,lines:z.array(z.strictObject({speaker:text,text})).min(4).max(6)})
]);
export const wordSchema=z.strictObject({id,target:text,source:text,alternates:z.array(text),image:z.string().nullable(),audio:z.string().nullable(),romanization:text.optional(),tags:z.array(id).min(1),partOfSpeech:text});
const tip=z.strictObject({text,target:text,source:text,romanization:text.optional()});
const lesson=z.strictObject({id,title:text,wordIds:z.array(id).min(1),exercises:z.array(exerciseSchema).min(10).max(15)});
const skill=z.strictObject({id,title:text,local:text,description:text,tips:z.array(tip).min(1),lessons:z.array(lesson).min(1).max(5)});
const unit=z.strictObject({id,title:text,description:text,boss:text,icon:text,skills:z.array(skill).min(1)});
export const courseSchema: z.ZodType<Course> = z.strictObject({id,sourceLanguage:text,targetLanguage:text,locale:text,direction:z.enum(['ltr','rtl']),words:z.array(wordSchema).min(1),units:z.array(unit).min(1)});
