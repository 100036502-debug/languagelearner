import test from 'node:test';
import assert from 'node:assert/strict';
import {createSession,lessonAction,lessonView} from '../src/features/lesson.js';
import {createGame,gameAction,gameView,stopGame} from '../src/features/games.js';
import {nextLesson} from '../src/data/course.js';
import {checkAnswer} from '../src/lib/logic.js';
import {store} from '../src/store/progress.js';

// Exercise the same command handlers used for click/touch and keyboard events.
const ctx={render(){},leave(){},modal(){},toast(){}};
globalThis.window={matchMedia:()=>({matches:true})};
globalThis.document={getElementById:()=>null};
const press=(s,command)=>lessonAction(s,command,ctx);
function answer(s){
 const x=s.current;
 if(x.type==='speaking'){press(s,'lesson-skip');return;}
 if(x.type==='match'){for(const [i] of x.pairs.entries()){press(s,`pair:a:${i}`);press(s,`pair:b:${i}`);}return;}
 if(s.options.length){const i=s.options.findIndex(o=>checkAnswer(o,x.answers,false)==='correct');assert.ok(i>=0,x.id);press(s,`option:${i}`);}
 else if(s.tiles.length){for(const t of x.answers[0].split(' ')){const i=s.tiles.findIndex((w,i)=>!s.built.includes(i)&&checkAnswer(t,[w],false)==='correct');assert.ok(i>=0,x.id);press(s,`tile:${i}`);}}
 else s.draft=x.answers[0];
 press(s,'lesson-check');
}
test('warm-up wins XP and the first trail lesson covers all exercise types',()=>{
 store.reset();const mini=createSession('mini');
 for(let i=0;i<4;i++){answer(mini);assert.ok(mini.feedback);press(mini,'lesson-next');}
 assert.ok(mini.done);assert.match(lessonView(mini),/First steps, big win!/);assert.equal(store.get().onboarded,true);assert.ok(store.get().xp>0);
 const l=createSession('lesson','say-hello');assert.equal(l.total,15);
 const wrong=l.options.findIndex(o=>checkAnswer(o,l.current.answers,false)==='wrong');press(l,`option:${wrong}`);press(l,'lesson-check');
 assert.equal(l.feedback.result,'wrong');assert.equal(store.get().hearts,4);assert.equal(l.queue.length,16);
 press(l,'lesson-next');assert.equal(l.cleared,0);
 for(let i=0;i<15;i++){answer(l);assert.ok(l.feedback,l.current.id);press(l,'lesson-next');}
 assert.ok(l.done);assert.ok(l.done.accuracy<1);assert.equal(nextLesson(store.get()).id,'be-polite');assert.ok(store.get().cards['say-hello-hola'].repetitions>=1);
});
test('running out of hearts pauses a lesson without losing its remaining questions',()=>{
 store.reset();store.update({hearts:1});const s=createSession('lesson','say-hello');const wrong=s.options.findIndex(o=>checkAnswer(o,s.current.answers,false)==='wrong');press(s,`option:${wrong}`);press(s,'lesson-check');press(s,'lesson-next');
 assert.equal(s.paused,true);assert.match(lessonView(s),/Time for a breather/);press(s,'lesson-refill');assert.equal(store.get().hearts,5);assert.equal(store.get().gems,75);assert.equal(s.paused,false);assert.equal(s.queue.length,15);
});
const gamePress=(s,command)=>gameAction(s,command,ctx);
test('word blitz advances translations and power-ups, ending with XP and a high score',async()=>{
 store.reset();const s=createGame('blitz');gamePress(s,'game-start:default');
 try{const before=s.ends;gamePress(s,'game-power:time');assert.equal(s.ends,before+5000);gamePress(s,'game-power:half');assert.equal(s.options.length,2);
  for(let i=0;i<7;i++)gamePress(s,`game-answer:${s.options.indexOf(s.word.source)}`);
  assert.ok(s.score>=7);s.ends=performance.now()-1;
  await new Promise(resolve=>setTimeout(resolve,180));assert.ok(s.result.won);assert.equal(store.get().highScores.blitz,s.score);assert.ok(store.get().xp>0);
 }finally{stopGame(s);}
});
test('boss battle advances phases, records damage and drops loot',()=>{
 store.reset();const s=createGame('boss');gamePress(s,'game-start:unit-1');
 for(let i=0;i<10&&!s.result;i++)gamePress(s,`game-answer:${s.options.indexOf(s.word.source)}`);
 assert.equal(s.hp,0);assert.equal(s.result.won,true);assert.equal(store.get().bosses['unit-1'],1);assert.ok(s.result.gems>=8);
});
test('memory game matches every pair and records a best time',()=>{
 store.reset();const s=createGame('memory');gamePress(s,'game-start:medium');
 for(let i=0;i<s.count;i++){const indexes=s.cards.flatMap((c,j)=>c.pair===i?[j]:[]);for(const j of indexes)gamePress(s,`game-flip:${j}`);}
 assert.ok(s.result.won);assert.equal(s.matched.length,6);assert.equal(store.get().games['memory-medium'],1);assert.match(gameView(s),/Nicely played/);
});
test('sentence sprint builds Spanish phrases and the daily puzzle pays once',()=>{
 store.reset();const s=createGame('sprint');gamePress(s,'game-start:default');
 try{for(let i=0;i<10&&!s.result;i++){for(const t of s.word.target.split(' '))gamePress(s,`game-tile:${s.tiles.findIndex((w,j)=>t===w&&!s.built.includes(j))}`);gamePress(s,'game-submit');}
  assert.ok(s.result.won);assert.equal(s.player,100);
 }finally{stopGame(s);}
 const puzzle=createGame('puzzle');gamePress(puzzle,'game-start:default');puzzle.draft=puzzle.secret;gamePress(puzzle,'game-submit');const before=store.get().xp;
 assert.equal(puzzle.puzzle.done,true);assert.match(gameView(puzzle),/Copy result/);gamePress(puzzle,'game-submit');assert.equal(store.get().xp,before);
});
test('story decisions branch to multiple endings and karaoke has a skip fallback',()=>{
 store.reset();const s=createGame('story');gamePress(s,'game-start:cafe');gamePress(s,'game-answer:1');gamePress(s,'game-hint');assert.ok(s.hint);gamePress(s,'game-answer:0');assert.equal(s.scene,'garden');gamePress(s,'game-submit');assert.ok(s.result.won);
 const k=createGame('karaoke');gamePress(k,'game-start:default');gamePress(k,'game-record');assert.match(gameView(k),/recognition isn’t available/);
 for(let i=0;i<5;i++)gamePress(k,'game-submit');assert.ok(k.result);
});

test('falling words spawns a tile, clears a translation, and pays at the end of the round',async()=>{
 store.reset();const s=createGame('falling');gamePress(s,'game-start:default');
 try{
  await new Promise(resolve=>setTimeout(resolve,220));assert.ok(s.fall.length);
  s.draft=s.fall[0].word.source;gamePress(s,'game-submit');assert.equal(s.score,1);assert.equal(s.fall.length,0);
  s.ends=performance.now()-1;await new Promise(resolve=>setTimeout(resolve,220));
  assert.ok(s.result.won);assert.equal(store.get().highScores.falling,1);assert.equal(store.get().scoreHistory.falling[0].score,1);
 }finally{stopGame(s);}
});
