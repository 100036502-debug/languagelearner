import {bar, button, close, emblem, e, icon, mascot, speech} from '../components/ui.js';
import {course, exercisesById, lessonMap, reviewWords, nextLesson, wordMap} from '../data/course.js';
import {checkAnswer, comboMultiplier, lessonXP, shuffle} from '../lib/logic.js';
import {recordAttempt, reward, store} from '../store/progress.js';
import {canSpeak, recognize, sound} from '../lib/audio.js';

export const practiceExercise=(word,i=0,types='mixed')=>{
 const w=word, options=shuffle([w,...shuffle(course.words.filter(v=>v.source!==w.source&&v.target!==w.target)).filter((v,i,a)=>a.findIndex(q=>q.source===v.source)===i).slice(0,3)]);
 const type=types==='mixed'?(i%3===1?'typing':'choice'):types;
 return {id:`review:${w.id}`,wordIds:[w.id],type,prompt:type==='typing'?`Translate into English: “${w.target}”`:`What does “${w.target}” mean?`,options:options.map(x=>x.source),answers:[w.source,...w.alternates],explanation:`“${w.target}” means “${w.source}.”`,image:w.image};
};
const miniExercises=()=>{
 const l=lessonMap.get('say-hello');if(!l||course.id!=='en-es')return course.units[0].skills[0].lessons[0].exercises.filter(x=>['choice','picture','blank','bank'].includes(x.type)).slice(0,4);return [l.exercises[0],{...l.exercises[2],type:'choice',options:['Thank you','Hello','Please','Goodbye']},{...l.exercises[3],tiles:['Sí','No','Hola']},{...l.exercises[9]}];
};
export function createSession(kind,id,settings={}){
 const p=store.get(),lesson=lessonMap.get(id),recent=p.history.slice(-4), accuracy=recent.length?recent.reduce((sum,h)=>sum+h.accuracy,0)/recent.length:1;
 let list,heading,detail;
 if(kind==='mini'){list=miniExercises();if(!list.length)list=course.units[0].skills[0].lessons[0].exercises.slice(0,4);heading='Trail warm-up';detail=`Your first taste of ${course.targetLanguage}`;}
 else if(kind==='placement'){list=course.id==='en-es'?['be-polite','order-politely','explore-town','pay-at-the-stall'].flatMap(k=>lessonMap.get(k).exercises.filter((x,i)=>[0,2].includes(i))):course.units.slice(0,3).flatMap(u=>u.skills[0].lessons[0].exercises.filter(x=>['choice','typing'].includes(x.type)).slice(0,3));heading='Find your starting point';detail='No hearts at stake';}
 else if(kind==='review'||kind==='mistakes'){
  const recentErrors=Object.entries(p.mistakes).sort((a,b)=>b[1]-a[1]).map(([id])=>exercisesById.get(id)??(id.startsWith('review:')&&wordMap.has(id.slice(7))?practiceExercise(wordMap.get(id.slice(7))):null)).filter(Boolean);
  list=kind==='mistakes'&&recentErrors.length?recentErrors.slice(0,10):reviewWords(p).slice(0,10).map((w,i)=>practiceExercise(w,i));heading=kind==='mistakes'?'Mistakes review':'Trail practice';detail='Grow stronger at your own pace';
 }else if(kind==='shortcut'){list=lesson.exercises.filter(x=>['choice','typing','blank'].includes(x.type)).slice(0,7);heading='Trail checkpoint';detail='Show what you already know';}
 else {list=[...lesson.exercises];if(recent.length>=2&&accuracy<.6){const weak=reviewWords(p).filter(w=>p.cards[w.id]).slice(0,2);list.unshift(...weak.map((w,i)=>practiceExercise(w,i,'choice')));}heading=lesson.title;detail=lesson.skill.title;}
 return {kind,id,heading,detail,queue:[...list],total:list.length,cleared:0,combo:0,best:0,attempts:0,misses:0,firstMisses:new Set(),started:Date.now(),current:null,feedback:null,done:null,paused:false,recording:false,hintAudio:false,recognition:null,settings,...newQuestion(list[0])};
}
function newQuestion(x){return {current:x,selected:null,draft:'',tiles:shuffle(x.tiles??[]),built:[],options:shuffle(x.options??[]),pairsA:shuffle((x.pairs??[]).map((p,i)=>({...p,i}))),pairsB:shuffle((x.pairs??[]).map((p,i)=>({...p,i}))),pairDone:[],pairSelection:null,pairError:false,feedback:null,hintAudio:!canSpeak(),recording:false,recordMsg:'',confidence:null};}
function questionBody(s){
 const x=s.current,readOnly=!!s.feedback,audio=x.audioText??'';
 const word=wordMap.get(x.wordIds[0]),image=x.image??null;
 const discovery=x.type==='choice'&&word&&!store.get().cards[word.id]&&!readOnly;
 const picture=(image&&['choice','picture'].includes(x.type))||discovery?`<div class="picture ${discovery?'discovery':''}">${image?`<span aria-hidden="true">${e(image)}</span>`:''}${x.type==='choice'&&word?`<div class="discovery-audio">${discovery?`<small>NEW WORD</small>${word.romanization?`<strong>${e(word.romanization)}</strong>`:''}`:''}${speech(word.target)}</div>`:''}</div>`:'';
 const audioUI=audio?`<div class="audio-group">${speech(audio)}${speech(audio,true)}<button class="small-link bare" data-action="lesson-transcript">${s.hintAudio?'Hide':'Show'} transcript</button></div>${s.hintAudio?`<p class="transcript" lang="${e(course.locale)}">${e(audio)}</p>`:''}`:'';
 const choice=()=>`<div class="choice-grid">${s.options.map((o,i)=>`<button type="button" class="choice ${s.selected===i?'selected':''} ${s.feedback&&checkAnswer(o,x.answers,false)==='correct'?'answer-right':''} ${s.feedback?.result==='wrong'&&s.selected===i?'answer-wrong':''}" data-action="option:${i}" aria-pressed="${s.selected===i}" ${readOnly?'disabled':''}><kbd>${i+1}</kbd><span>${e(o)}</span>${s.feedback&&checkAnswer(o,x.answers,false)==='correct'?icon('check',18):s.feedback?.result==='wrong'&&s.selected===i?icon('x',18):''}</button>`).join('')}</div>`;
 const typing=()=>`<label class="sr-only" for="lesson-answer">Your translation</label><input class="answer-input" id="lesson-answer" data-input="lesson" placeholder="Type your answer here…" autocomplete="off" value="${e(s.draft)}" ${readOnly?'readonly':''}>`;
 if(x.type==='speaking')return `${audioUI}<p class="spoken-phrase" lang="${e(course.locale)}">${e(audio)}</p><div class="speak-controls">${button(s.recording?'Listening…':'Tap to speak','lesson-record',{icon:'mic',disabled:readOnly||s.recording})}${button('Can’t speak now','lesson-skip',{style:'secondary',disabled:readOnly})}</div>${s.recording?'<div class="waveform" aria-label="Microphone is listening">'+Array.from({length:13},(_,i)=>`<i style="--i:${i}"></i>`).join('')+'</div>':''}<p class="muted" role="status">${e(s.recordMsg)}${s.confidence===null?'':` · ${Math.round(s.confidence*100)}% confidence`}</p>`;
 if(x.type==='match'){
  const column=(pairs,side)=>`<div>${pairs.map(p=>`<button class="choice pair ${s.pairDone.includes(p.i)?'matched':''} ${s.pairSelection?.side===side&&s.pairSelection.i===p.i?'selected':''}" data-action="pair:${side}:${p.i}" ${readOnly||s.pairDone.includes(p.i)?'disabled':''} aria-pressed="${s.pairSelection?.side===side&&s.pairSelection.i===p.i}">${e(p[side])}${s.pairDone.includes(p.i)?icon('check',15):''}</button>`).join('')}</div>`;
  return `<div class="match-grid">${column(s.pairsA,'a')}${column(s.pairsB,'b')}</div><p class="match-status ${s.pairError?'pink':'mint'}" role="status">${s.pairError?icon('x',15)+' Not a pair. Try again.':`${s.pairDone.length} / ${s.pairsA.length} matched`}</p>`;
 }
 if(x.type==='bank'||x.type==='hearbank')return `${audioUI}<div class="built-line" aria-label="Your sentence">${s.built.length?s.built.map(i=>`<button class="tile" data-action="tile:${i}" ${readOnly?'disabled':''} aria-label="Remove ${e(s.tiles[i])}">${e(s.tiles[i])}</button>`).join(''):'<span>Tap words to build your answer</span>'}</div><div class="tile-bank" aria-label="Available words">${s.tiles.map((t,i)=>`<button class="tile ${s.built.includes(i)?'used':''}" data-action="tile:${i}" ${readOnly||s.built.includes(i)?'disabled':''}>${e(t)}</button>`).join('')}</div>`;
 if(x.type==='story')return `<div class="dialogue">${x.lines.map((line,i)=>`<div class="dialogue-line"><span class="dialogue-avatar ${i%2?'blue':'pink'}">${e(line.speaker[0])}</span><div><small>${e(line.speaker)}</small><p lang="${e(course.locale)}">${e(line.text)}</p></div>${speech(line.text)}</div>`).join('')}</div>${choice()}`;
 return picture+audioUI+(s.options.length?choice():typing());
}
const typeTag={choice:'Meaning',picture:'Picture word',typing:'Translation',bank:'Word builder',listening:'Listening',speaking:'Pronunciation',match:'Match pairs',blank:'Fill in the blank',hearbank:'Listen and build',story:'Mini dialogue'};
export function lessonView(s){
 if(s.done)return finishView(s);
 if(s.paused)return `<main class="lesson-screen"><div class="lesson-top">${close('lesson-exit','Leave lesson')}${bar(s.cleared,s.total,'lavender','Lesson progress')}<span class="pink">${icon('heart',23)} 0</span></div><div class="lesson-body center">${mascot('sad','lesson-pip')}<h1>Time for a breather</h1><p class="muted">You’re out of hearts. Refill for 25 gems, earn one in practice, or turn off heart limits.</p><div class="actions center-actions">${button('Refill and keep going','lesson-refill',{icon:'heart'})}${button('Turn off heart limits','lesson-unlimited',{style:'secondary'})}${button('Leave for practice','lesson-review',{style:'secondary'})}</div></div></main>`;
 const x=s.current;if(!x)return '';
 const p=store.get(),result=s.feedback?.result, valid=s.selected!==null||s.draft.trim()||s.built.length,speaking=x.type==='speaking',match=x.type==='match';
 const banner=result?`<div class="feedback ${result==='wrong'?'negative':'positive'}" role="status"><div class="feedback-head">${icon(result==='wrong'?'x':'check',24)}<strong>${result==='wrong'?'Not quite!':result==='typo'?'Nice! A tiny typo.':result==='skip'?'No worries!':'Nice work!'}</strong></div><p>${result==='wrong'||result==='typo'?`<b>Correct answer:</b> ${e(x.type==='match'?x.pairs.map(p=>`${p.a} = ${p.b}`).join('; '):x.answers[0])} · `:''}${e(result==='skip'?'You can practice this phrase anytime.':x.explanation)}</p><button class="small-link bare" data-action="lesson-report">${s.reported?'Thanks for the report':'Report a problem'}</button></div>`:'';
 return `<main class="lesson-screen"><div class="lesson-top">${close('lesson-exit','Leave lesson')}${bar(s.cleared,s.total,'lavender','Lesson progress')}<span class="lesson-hearts pink">${icon('heart',25)} <strong>${p.settings.unlimited?'∞':p.hearts}</strong></span></div><div class="lesson-body ${result==='wrong'?'shake':''}"><div class="lesson-subhead"><div class="eyebrow">${icon('flag',14)} ${e(s.heading)} <span>·</span> ${e(typeTag[x.type]??x.type)}</div>${s.combo>=2?`<span class="combo" role="status">${icon('fire',19)} ${s.combo} combo${s.combo>=5?` · ×${comboMultiplier(s.combo)}`:''}</span>`:''}</div><h1 tabindex="-1" data-question>${e(x.prompt)}</h1>${questionBody(s)}</div><footer class="lesson-bottom ${result?'has-feedback':''}"><div class="lesson-bottom-inner">${banner}<div class="lesson-buttons">${result?button('Continue','lesson-next',{arrow:true}):speaking||match?'<span class="muted">'+(speaking?'Speak or skip to continue.':'Choose one card from each column.')+'</span>':`${button('Check answer','lesson-check',{arrow:true,disabled:!valid})}`}</div></div></footer></main>`;
}
function finishView(s){
 const d=s.done,active=nextLesson(store.get()),placement=s.kind==='placement';
 return `<main class="lesson-screen result-screen"><div class="lesson-top">${close('lesson-done','Return to learning path')}</div><div class="lesson-body center result-body">${d.accuracy>=.7?`<div class="confetti" aria-hidden="true">${Array.from({length:24},(_,i)=>`<i style="--i:${i};--x:${(i*31)%94+3}%;--turn:${i*42}deg"></i>`).join('')}</div>`:''}${mascot(d.levelUp||d.milestone?'celebrating':d.accuracy>=.7?'cheering':'happy','result-pip')}<div class="eyebrow">${icon('spark',14)} ${d.levelUp?`LEVEL ${d.level} UNLOCKED`:'TRAIL CHECKPOINT'}</div><h1 tabindex="-1" data-question>${placement?'Starting point found!':s.kind==='mini'?'First steps, big win!':s.kind==='review'||s.kind==='mistakes'?'Practice complete!':s.kind==='shortcut'&&d.accuracy<.85?'Keep exploring!':'Lesson complete!'}</h1><p class="muted">${e(placement?`You’ll start at Unit ${store.get().placed+1}. You can revisit earlier lessons any time.`:s.kind==='shortcut'&&d.accuracy<.85?'Try the full lesson for more practice. The checkpoint needs 85% accuracy.':d.milestone?`${d.streak} days on the trail! Pip is throwing a party.`:d.accuracy>=.9?'Pip thinks you nailed it. (Pip is right.)':'Every little step counts. Keep going, explorer!')}</p><div class="result-metrics">${[['bolt','gold',`+${d.xp}`,'XP earned'],['target','mint',`${Math.round(d.accuracy*100)}%`,'Accuracy'],['clock','blue',`${Math.floor(d.ms/60000)}:${String(Math.floor(d.ms/1000)%60).padStart(2,'0')}`,'Time'],['fire','pink',d.combo,'Best combo']].map(([i,c,v,l])=>`<div class="result-metric">${emblem(i,c)}<strong ${l==='XP earned'?`data-count-xp="${d.xp}"`: ''}>${v}</strong><small>${l}</small></div>`).join('')}</div><div class="result-extra"><span class="cyan">${icon('gem',18)} +${d.gems} gems</span>${store.get().settings.streakVisible?`<span class="gold">${icon('fire',18)} ${d.streak} day streak</span>`:''}</div><div class="actions center-actions">${active&&s.kind!=='shortcut'&&s.kind!=='review'&&s.kind!=='mistakes'?button(`Start ${active.title}`,`lesson:${active.id}`,{arrow:true}):''}${button('Back to the trail','lesson-done',{style:'secondary'})}</div></div></main>`;
}
function submit(s,answer,ctx,override){
 if(s.feedback)return;const x=s.current;if(!override&&!answer.trim())return;
 const result=override??checkAnswer(answer,x.answers,x.type==='typing'||x.type==='listening'||x.type==='speaking');const wrong=result==='wrong',skip=result==='skip';
 if(!skip){s.attempts++;if(wrong){s.misses++;s.firstMisses.add(x.id);s.combo=0;if(!['placement','shortcut'].includes(s.kind))s.queue.push(x);}else{s.combo++;s.best=Math.max(s.combo,s.best);}recordAttempt(x.wordIds,x.id,result,!['mini','placement','review','mistakes','shortcut'].includes(s.kind));sound(wrong?'wrong':'correct',s.combo);if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)navigator.vibrate?.(wrong?28:8);}
 s.feedback={result};s.recording=false;s.recognition?.abort();s.recognition=null;s.reported=false;ctx.render('lesson-next');
}
function advance(s,ctx){
 if(!s.feedback)return;const wrong=s.feedback.result==='wrong';if(!wrong||['placement','shortcut'].includes(s.kind))s.cleared++;
 if(wrong&&store.get().hearts<=0&&!store.get().settings.unlimited&&!['placement','mini','review','mistakes','shortcut'].includes(s.kind)){s.queue.shift();s.paused=true;ctx.render('lesson-refill');return;}
 s.queue.shift();if(s.queue.length){Object.assign(s,newQuestion(s.queue[0]));ctx.render('question');return;}
 const accuracy=s.attempts?Math.max(0,(s.attempts-s.misses)/s.attempts):0, ms=Date.now()-s.started, xp=lessonXP(accuracy,ms,s.best)*(s.kind==='mini'?0.6:1);const practice=['review','mistakes'].includes(s.kind),cleared=s.kind!=='shortcut'||accuracy>=.85;
 if(s.kind==='placement')store.update({placed:Math.min(course.units.length-1,accuracy>=.875?2:accuracy>=.625?1:0),onboarded:true});if(s.kind==='mini')store.update({onboarded:true});
 s.done=reward({xp,gems:Math.ceil(accuracy*4)+2,combo:s.best,lessonId:s.kind==='mini'?'warm-up':s.kind==='placement'?'placement':practice?s.kind:cleared?s.id:null,accuracy,ms,practice});sound(s.done.levelUp?'level':s.done.milestone?'streak':'win');ctx.render('question');
}
export function lessonAction(s,a,ctx){
 const [action,j,k]=a.split(':');if(!s)return;
 if(action==='lesson-exit'){if(s.done)ctx.leave();else ctx.modal('Leave this lesson?','Your exercise progress won’t be saved. XP and rewards are earned when you finish.',`${button('Keep going','close-modal')}${button('Leave lesson','lesson-done',{style:'secondary'})}`);return;}
 if(action==='lesson-done'){ctx.leave();return;}
 if(action==='lesson-review'){ctx.leave('practice');return;}
 if(action==='lesson-refill'||action==='lesson-unlimited'){
  const p=store.get();if(action==='lesson-refill'){if(p.gems<25){ctx.toast('Not enough gems. Try a heart-earning practice instead.');return;}store.update({hearts:5,gems:p.gems-25,heartAnchor:Date.now()});}else store.settings({unlimited:true});s.paused=false;Object.assign(s,newQuestion(s.queue[0]));ctx.render('question');return;
 }
 if(action==='lesson-next'){advance(s,ctx);return;}
 if(action==='lesson-report'){if(!s.reported){const p=store.get();store.update({reactions:[...p.reactions,`report:${s.current.id}`]});s.reported=true;ctx.toast('Report saved on this device.');ctx.render('lesson-report');}return;}
 if(action==='lesson-transcript'){s.hintAudio=!s.hintAudio;ctx.render('lesson-transcript');return;}
 if(s.feedback)return;
 if(action==='option'){s.selected=+j;ctx.render(a);return;}
 if(action==='tile'){s.built=s.built.includes(+j)?s.built.filter(i=>i!==+j):[...s.built,+j];ctx.render();return;}
 if(action==='pair'){const before=s.pairSelection; s.pairError=false;
  if(!before||before.side===j)s.pairSelection={side:j,i:+k};else if(before.i===+k){s.pairDone.push(+k);s.pairSelection=null;if(s.pairDone.length===s.pairsA.length){submit(s,'matched',ctx);return;}sound('correct',s.pairDone.length);}else{s.pairSelection=null;s.pairError=true;submit(s,'',ctx,'wrong');return;}ctx.render();return;
 }
 if(action==='lesson-check'){submit(s,s.selected!==null?s.options[s.selected]:s.built.length?s.built.map(i=>s.tiles[i]).join(' '):s.draft,ctx);return;}
 if(action==='lesson-skip'){submit(s,'',ctx,'skip');return;}
 if(action==='lesson-record'){
  s.recordMsg='';s.recording=true;
  s.recognition=recognize({locale:course.locale,onResult:(results)=>{const best=results.find(r=>checkAnswer(r.text,s.current.answers,true)!=='wrong')??results[0];if(!best)return;s.confidence=best.confidence;s.recordMsg=`Heard: “${best.text}”`;submit(s,best.text,ctx);},onEnd:()=>{if(s.recording){s.recording=false;ctx.render();}},onError:msg=>{s.recording=false;s.recordMsg=msg;ctx.render('lesson-skip');}});ctx.render();
 }
}
export function onboarding(step,profile){
 const reasons=['For fun','For travel','For family','For work or school'];
 const panels=[`<h1>Little lessons. Big adventures.</h1><p>Meet Pip, your trail buddy. Start with ${e(course.targetLanguage)} and learn one tiny step at a time.</p><div class="onboard-course"><strong>${e(course.targetLanguage)}</strong> <small>For ${e(course.sourceLanguage)} speakers</small> ${icon('check',20)}</div>`,
 `<h1>What’s your reason to roam?</h1><p>Make the trail your own.</p><div class="onboard-grid">${reasons.map((reason,i)=>button(reason,`onboard-reason:${i}`,{style:profile.reason===reason?'primary':'secondary',icon:['spark','map','users','book'][i]})).join('')}</div>`,
 `<h1>Choose your daily pace</h1><p>Any time spent learning is a win. You can change this later.</p><div class="onboard-grid">${[[5,'Casual'],[10,'Regular'],[15,'Serious'],[20,'Intense']].map(([minutes,tag])=>button(`${tag} · ${minutes} min`,`onboard-goal:${minutes}`,{style:profile.goal===minutes?'primary':'secondary'})).join('')}</div>`,
 `<h1>Ready to hit the trail?</h1><p>Say your first ${e(course.targetLanguage)} words in a quick warm-up, or see how far ahead you can start.</p>`];
 return `<main class="lesson-screen onboard"><div class="lesson-top">${close('onboard-close','Back to the trail')}${bar(step+1,4,'lavender','Setup progress')}</div><div class="lesson-body center">${mascot('happy','lesson-pip')}${panels[step]}<div class="actions center-actions">${step===3?`${button('Start from zero','onboard-mini',{arrow:true})}${button('Take a placement test','onboard-place',{style:'secondary'})}`:`${button('Continue','onboard-next',{arrow:true})}${step===0?button('Jump to the warm-up','onboard-mini',{style:'ghost'}):''}`}</div></div></main>`;
}
