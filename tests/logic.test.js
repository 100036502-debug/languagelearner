import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceStreak,checkAnswer,dayKey,dayNumber,editDistance,HEART_TIME,lessonXP,levelFromXP,localDay,loseHeart,normalize,puzzleColors,regenerate,schedule,shuffle} from '../src/lib/logic.js';
import {createProgressStore,defaults,restore,store,reward,buy,refreshHearts,recordAttempt,dayStats,effectiveStreak} from '../src/store/progress.js';

test('normalization, alternate translations, and fuzzy answers',()=>{
 assert.equal(normalize('  ¿Cómo  ESTÁS? '),'como estas');
 assert.equal(checkAnswer('HI!',['hola','Hi']),'correct');
 assert.equal(checkAnswer('You’re welcome.',['You\'re welcome']),'correct');
 assert.equal(checkAnswer('garcias',['gracias']),'typo');
 assert.equal(checkAnswer('garcias',['gracias'],false),'wrong');
 assert.equal(checkAnswer('no',['yo']),'wrong');
 assert.equal(checkAnswer(' ',['hello']),'wrong');
 assert.equal(editDistance('claro','carlo'),2);
});
test('lesson XP rewards accuracy, speed and combo; player levels increase at the expected thresholds',()=>{
 assert.equal(lessonXP(1,45_000,15),33);
 assert.equal(lessonXP(0,95_000,0),10);
 assert.equal(levelFromXP(0),1);assert.equal(levelFromXP(74),1);
 assert.equal(levelFromXP(75),2);assert.equal(levelFromXP(300),3);
});
test('hearts regenerate in 4-hour steps and preserve the partial timer',()=>{
 const p=loseHeart({hearts:5,heartAnchor:0},100);
 assert.deepEqual(p,{hearts:4,heartAnchor:100});
 assert.deepEqual(regenerate(p,HEART_TIME+99),p);
 assert.deepEqual(regenerate(p,HEART_TIME+100),{hearts:5,heartAnchor:HEART_TIME+100});
 assert.deepEqual(regenerate({hearts:0,heartAnchor:0},2*HEART_TIME+40),{hearts:2,heartAnchor:2*HEART_TIME});
 assert.equal(regenerate({hearts:0,heartAnchor:0},100*HEART_TIME).hearts,5);
});
test('daily streaks are idempotent, timezone-backtracking safe, and calendar based',()=>{
 const p={...defaults(),streak:4,lastDay:'2026-03-07'};
 assert.deepEqual(advanceStreak(p,'2026-03-07'),{});
 assert.deepEqual(advanceStreak(p,'2026-03-06'),{});
 assert.equal(dayKey(dayNumber('2026-03-07')+1),'2026-03-08');
 assert.equal(advanceStreak(p,'2026-03-08').streak,5);
 assert.equal(advanceStreak(p,'2026-03-09').streak,1);
 assert.equal(effectiveStreak(p,'2026-03-09'),0);
 const frozen={...p,freezes:2};
 assert.equal(advanceStreak(frozen,'2026-03-09').freezes,1);
 assert.equal(advanceStreak(frozen,'2026-03-09').streak,5);
 const weekend={...p,lastDay:'2026-03-06',amulet:true};
 assert.equal(advanceStreak(weekend,'2026-03-09').streak,5);
 assert.equal(advanceStreak(weekend,'2026-03-09').amulet,false);
});
test('SRS schedules longer intervals after successes and a short retry after a mistake',()=>{
 const day=24*3_600_000;
 const first=schedule(null,5,0);assert.equal(first.due,day);assert.equal(first.repetitions,1);
 const second=schedule(first,5,day);assert.equal(second.interval,3);assert.equal(second.due,4*day);
 const third=schedule(second,4,4*day);assert.ok(third.interval>second.interval);
 const miss=schedule(third,1,100);assert.equal(miss.repetitions,0);assert.equal(miss.due,600100);assert.ok(miss.ease<third.ease);
});
test('the storage adapter round-trips progress and rejects unsafe or obsolete backups',()=>{
 let value;const adapter={load:()=>value,save:s=>{value=JSON.parse(JSON.stringify(s));}};
 const p=createProgressStore(adapter);p.update({xp:50,hearts:2});p.settings({goal:10,theme:'light'});
 const restored=createProgressStore(adapter);assert.equal(restored.get().xp,50);assert.equal(restored.get().hearts,2);assert.equal(restored.get().settings.goal,10);assert.equal(restored.get().settings.theme,'light');
 assert.throws(()=>restore({version:2}));assert.equal(restore({version:1,hearts:99,xp:-4}).hearts,5);
 assert.equal(restore({version:1,history:[{accuracy:'<html>'}]}).history.length,0);
 assert.equal(restore({version:1,lastDay:'2026-02-31'}).lastDay,null);
});
test('reward transactions count quests, grant XP/streaks, and support free practice',()=>{
 store.reset();const d=localDay();reward({xp:22,gems:6,combo:10,lessonId:'test',accuracy:1,ms:30000});
 const p=store.get();assert.equal(p.xp,22);assert.equal(p.gems,106);assert.equal(p.streak,1);
 assert.equal(p.lastDay,d);assert.deepEqual(dayStats(p),{xp:22,combo:10,perfect:1,minutes:.5,lessons:1});
 assert.equal(dayStats(p,'2000-01-01').xp,0);
 recordAttempt(['w1'],'sample','wrong');assert.equal(store.get().hearts,4);assert.equal(store.get().cards.w1.repetitions,0);
 reward({xp:12,lessonId:'review',accuracy:.8,practice:true});assert.equal(store.get().hearts,5);assert.equal(store.get().streak,1);assert.deepEqual(Object.keys(store.get().lessons),['test']);
 store.settings({unlimited:true});recordAttempt(['w1'],'sample','wrong');assert.equal(store.get().hearts,5);
 store.reset();
});
test('shop cannot over-equip freezes or spend currency on a failed purchase',()=>{
 store.reset();store.update({gems:400});assert.match(buy('freeze'),/equipped/);assert.match(buy('freeze'),/equipped/);
 const before=store.get().gems;assert.match(buy('freeze'),/two freezes/);assert.match(buy('hearts'),/already full/);
 assert.equal(store.get().gems,before);
 store.update({hearts:0,heartAnchor:Date.now()-2*HEART_TIME});refreshHearts();assert.equal(store.get().hearts,2);buy('hearts');assert.equal(store.get().hearts,5);
 buy('boost');const r=reward({xp:10});assert.equal(r.xp,20);store.reset();
});
test('puzzle marks duplicate letters without overcounting and shuffle does not mutate input',()=>{
 assert.deepEqual(puzzleColors('cacao','casas'),['hit','hit','miss','hit','miss']);
 assert.deepEqual(puzzleColors('perro','rompe'),['near','near','near','miss','near']);
 const a=[1,2,3];assert.notDeepEqual(shuffle(a,()=>0),a);assert.deepEqual(a,[1,2,3]);
});
