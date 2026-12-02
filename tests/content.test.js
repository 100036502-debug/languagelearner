import test from 'node:test';
import assert from 'node:assert/strict';
import {course,lessons,nextLesson,unlocked,wordMap} from '../src/data/course.js';
import {validateCourse} from '../scripts/validate.mjs';
import {defaults} from '../src/store/progress.js';
import {createSession,lessonView,onboarding} from '../src/features/lesson.js';
import {gameHub,createGame,gameView,dailySecret,modes} from '../src/features/games.js';
import {learnPage} from '../src/features/learn.js';
import {practicePage,profilePage,settingsPage,questsPage,shopPage} from '../src/features/pages.js';
import {simulatedLeaderboard,weekStart} from '../src/data/social.js';

globalThis.window={};
test('starter course matches the authoring schema and covers the requested syllabus',()=>{
 assert.deepEqual(validateCourse(course),[]);
 assert.equal(course.units.length,5);assert.equal(course.units.flatMap(u=>u.skills).length,8);
 assert.equal(lessons.length,40);assert.equal(wordMap.size,600);
 for(const l of lessons)assert.equal(new Set(l.exercises.map(x=>x.type)).size,10,l.id);
});
test('storage-backed trail progression never unlocks a later lesson before its predecessor',()=>{
 const p=defaults(),first=lessons[0],second=lessons[1];assert.equal(nextLesson(p),first);assert.equal(unlocked(p,first),true);assert.equal(unlocked(p,second),false);
 p.lessons[first.id]=1;assert.equal(nextLesson(p),second);assert.equal(unlocked(p,second),true);
 p.placed=1;assert.equal(nextLesson(p).unit.id,'unit-2');
});
test('main screens render meaningful content from an empty progress state',()=>{
 const p=defaults();for(const [fn,text] of [[learnPage,'Learning path'],[gameHub,'Word Blitz'],[practicePage,'Mistakes review'],[profilePage,'Achievements'],[settingsPage,'Reset progress'],[questsPage,'Daily quests'],[shopPage,'Streak freeze']])assert.ok(fn(p).includes(text));
 assert.ok(onboarding(0,p.settings).includes('Jump to the warm-up'));
 for(const [kind,id] of [['mini',undefined],['lesson','say-hello'],['review',undefined],['placement',undefined]]) assert.ok(lessonView(createSession(kind,id)).includes('Lesson progress'));
 for(const [mode,name] of modes)assert.ok(gameView(createGame(mode)).includes(name));
});
test('content validation catches ambiguous choices and broken references',()=>{
 const copy=structuredClone(course),x=copy.units[0].skills[0].lessons[0].exercises[0];
 x.options.push('hello!');x.wordIds[0]='not-real';
 assert.ok(validateCourse(copy).some(x=>x.includes('Options not distinct')));
 assert.ok(validateCourse(copy).some(x=>x.includes('Unknown word not-real')));
});
test('simulated league scores are reproducible and accrue over the week',()=>{
 const p=defaults(),week='2026-05-04',mon=simulatedLeaderboard.getRows(p,week,week),sun=simulatedLeaderboard.getRows(p,week,'2026-05-10');
 assert.equal(mon.length,30);assert.equal(new Set(mon.map(r=>r.id)).size,30);
 assert.equal(weekStart('2026-05-10'),week);assert.deepEqual(mon,simulatedLeaderboard.getRows(p,week,week));
 assert.ok(sun.find(r=>r.id==='bot-3').xp>mon.find(r=>r.id==='bot-3').xp);
 assert.equal(dailySecret(week).length,5);assert.equal(dailySecret(week),dailySecret(week));
});
