import {bar,button,close,e,emblem,icon,mascot,routeButton,speech,stats,title} from '../components/ui.js';
import {course,unitMap,words,lessons,nextLesson,isCleared} from '../data/course.js';
import {stories} from '../data/stories.js';
import {checkAnswer,localDay,normalize,puzzleColors,shuffle,stableHash} from '../lib/logic.js';
import {recordAttempt,reward,store} from '../store/progress.js';
import {recognize,sound,speak} from '../lib/audio.js';

export const modes=[['blitz','Word Blitz','Translate as many words as you can in 60 seconds.','bolt','gold','TIMED'],['boss','Boss Battles','Face the guardians of the trail and win their treasure.','shield','pink','COMBAT'],['memory','Memory Match','Flip cards and find the Spanish–English pairs.','cards','blue','MEMORY'],['sprint','Sentence Sprint','Build sentences to race a nimble little ghost.','flag','mint','RACING'],['falling','Falling Words','Type translations before the falling words land.','leaf','mint','ARCADE'],['story','Story Adventure','Explore places and see how your choices change the ending.','book','lavender','STORY'],['puzzle','Daily Puzzle','Find the same five-letter Spanish word everyone plays today.','target','blue','DAILY'],['karaoke','Pronunciation Karaoke','Listen and speak in rhythm, one phrase at a time.','mic','pink','VOICE']];
const clock=()=>performance.now();
const quizPool=()=>{const pool=words.filter(w=>!w.target.includes(' ')&&w.source.length<27);return pool.length>=8?pool:words;};
const easyPool=()=>{const pool=words.slice(0,70).filter(w=>!w.target.includes(' '));return pool.length>=4?pool:words.slice(0,70);};
const phrasePool=()=>{const pool=words.filter(w=>w.target.split(' ').length>=2&&w.target.length<=35);return pool.length>=2?pool:words.slice(0,40);};
const dictionary=()=>[...new Set(words.map(w=>normalize(w.target)).filter(w=>/^\p{L}{5}$/u.test(w)))];
export const dailySecret=day=>{const d=dictionary();return d[stableHash(day)%d.length];};
const available=mode=>(course.id==='en-es'||!['story','karaoke'].includes(mode))&&(mode!=='puzzle'||dictionary().length>0);
const timeText=n=>`${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,'0')}`;
export function gameHub(p){return `<div class="learn-head">${title('THE WILD ARCADE','Games','Break up the trail with a little friendly competition.')}${stats(p)}</div><div class="page-body"><div class="feature-grid game-grid">${modes.filter(([id])=>available(id)).map(([id,title,desc,i,c,tag])=>`<section class="card feature-card game-card ${c}"><div class="game-art">${emblem(i,c,34)}<span class="game-tag">${tag}</span>${icon(i,76)}</div><h2>${title}</h2><p>${desc}</p><div class="game-card-foot">${routeButton('Play',`games/${id}`,{arrow:true,style:'secondary'})}<small>${Object.entries(p.highScores).some(([k])=>k.startsWith(id))?'Personal best saved':'New adventure'}</small></div></section>`).join('')}</div></div>`;}
function questionFrom(pool,s){const word=shuffle(pool.filter(w=>w.id!==s.word?.id))[0]??pool[0];const options=shuffle([word.source,...shuffle(quizPool().filter(w=>!([word.source,...word.alternates].map(normalize).includes(normalize(w.source))))).map(w=>w.source).filter((w,i,a)=>a.indexOf(w)===i).slice(0,3)]);return {word,options};}
const memoryDeck=count=>{const selected=[];for(const w of shuffle(quizPool())){if(!selected.some(v=>v.source===w.source||v.target===w.target))selected.push(w);if(selected.length>=count)break;}return shuffle(selected.flatMap((w,i)=>[{pair:i,text:w.target,lang:'es',word:w},{pair:i,text:w.source,lang:'en',word:w}]));};
const addSprintWord=s=>{s.word=shuffle(phrasePool().filter(w=>w.id!==s.word?.id))[0]??words[0];s.tiles=shuffle([...s.word.target.split(' '),...['voy','ahora','por','tú','una'].filter(t=>!s.word.target.split(' ').includes(t)).slice(0,2)]);s.built=[];};
export function createGame(mode,arg=''){
 const data=modes.find(g=>g[0]===mode);if(!data||!available(mode))return null;const s={mode,arg,title:data[1],started:0,last:0,result:null,timer:null,answerTimer:null,combo:0,best:0,score:0,notification:'',recognition:null};
 return s;
}
function start(s,arg,ctx){
 s.arg=arg;s.started=clock();s.last=s.started;s.result=null;s.notification='';s.score=0;s.combo=0;s.best=0;
 if(s.mode==='blitz'){s.ends=s.started+60000;s.powers={time:true,half:true,skip:true};Object.assign(s,questionFrom(easyPool(),s));}
 if(s.mode==='boss'){s.unit=unitMap.get(arg)??course.units[0];s.hp=100;s.player=4;s.flash='';const pool=s.unit.skills.flatMap(skill=>words.filter(w=>w.tags.includes(skill.id)));s.pool=pool;Object.assign(s,questionFrom(pool,s));}
 if(s.mode==='memory'){s.count=({easy:4,medium:6,hard:8})[arg]??4;s.cards=memoryDeck(s.count);s.count=s.cards.length/2;s.flipped=[];s.matched=[];s.lock=false;}
 if(s.mode==='sprint'){s.ends=s.started+52000;s.player=0;s.ghost=0;addSprintWord(s);}
 if(s.mode==='falling'){s.ends=s.started+50000;s.lives=3;s.fall=[];s.next=s.started;s.draft='';}
 if(s.mode==='story'){s.story=stories[arg]??stories.cafe;s.scene=s.story.start;s.misses=0;s.hint=false;}
 if(s.mode==='puzzle'){const day=localDay(),p=store.get();s.secret=dailySecret(day);s.puzzle=p.puzzle?.day===day?p.puzzle:{day,guesses:[],done:false};s.draft='';}
 if(s.mode==='karaoke'){s.phrases=['buenos días','me llamo Ana','por favor','quiero café','hasta mañana'];s.index=0;s.confidence=null;s.recording=false;s.progress=-1;s.wordsHeard=[];s.misses=0;}
 if(['blitz','falling','sprint'].includes(s.mode))s.timer=setInterval(()=>tick(s,ctx),120);
 ctx.render('game-heading');
}
function tick(s,ctx){if(s.result)return;const now=clock(),elapsed=now-s.started;
 if(s.mode==='sprint'){s.ghost=Math.min(100,Math.floor(elapsed/470));if(s.ghost>=100){finish(s,ctx,false);return;}}
 if(s.mode==='falling'){
  const expired=s.fall.filter(f=>f.end<=now);if(expired.length){s.fall=s.fall.filter(f=>f.end>now);s.lives=Math.max(0,s.lives-expired.length);s.combo=0;s.notification=`“${expired[0].word.target}” slipped past · ${expired[0].word.source}`;sound('wrong');}
  if(!s.lives){finish(s,ctx,false);return;}
  if(s.next<=now){const used=s.fall.map(f=>f.lane),lane=[0,1,2].find(n=>!used.includes(n));if(lane!==undefined){const word=shuffle((s.score<6?easyPool():quizPool()).filter(v=>!s.fall.some(f=>f.word.source===v.source||f.word.target===v.target)))[0];s.fall.push({word,lane,start:now,end:now+Math.max(4300,9000-s.score*200)});s.next=now+Math.max(1850,4300-s.score*125);}};
  const board=document.getElementById('falling-board');if(board){const signature=s.fall.map(f=>f.word.id).join(',');if(board.dataset.words!==signature){board.dataset.words=signature;board.innerHTML=fallingWords(s);}else for(const [i,node] of Array.from(board.children).entries())node.style.setProperty('--fall',`${fallPct(s.fall[i])}%`);}
 }
 if(now>=s.ends){finish(s,ctx,s.mode!=='sprint'&&s.score>0);return;}
 const ticker=document.getElementById('game-timer');if(ticker)ticker.textContent=timeText((s.ends-now+999)/1000);
 const score=document.getElementById('game-live');if(score)score.textContent=s.mode==='falling'?`${s.lives} lives · ${s.score} cleared`:s.mode==='sprint'?`Ghost: ${s.ghost}%`:`${s.score} points`;
 const ghost=document.getElementById('ghost-meter');if(ghost){ghost.querySelector('.meter>span').style.setProperty('--pct',`${s.ghost}%`);ghost.querySelector('.meter').setAttribute('aria-valuenow',s.ghost);}
 const note=document.getElementById('game-notice');if(s.mode==='falling'&&note&&note.textContent!==s.notification)note.textContent=s.notification;
}
function finish(s,ctx,won=true){
 if(s.result)return;clearInterval(s.timer);s.timer=null;clearTimeout(s.answerTimer);s.answerTimer=null;s.recognition?.abort();s.recognition=null;
 const ms=Math.round(clock()-s.started),key=s.mode==='memory'?`memory-${s.arg}`:s.mode==='boss'?`boss-${s.unit.id}`:s.mode;
 const score=s.mode==='memory'?Math.round(ms/100)/10:s.mode==='boss'?100-s.hp:s.score;
 const gems=won?Math.min(18,3+Math.floor(s.score/2)+(s.mode==='boss'?8:0)):s.score?2:0;
 const xp=won?Math.min(45,10+s.score*2):s.score?4+s.score:0;
 const payout=xp?reward({xp,gems,combo:s.best,ms,game:key,score,bossId:s.mode==='boss'&&won?s.unit.id:null}):{xp:0,gems:0};
 s.result={...payout,won,score,key,ms};sound(payout.levelUp?'level':won?'win':'wrong');ctx.render('game-heading');
}
const gameNotice=(s)=>`<p class="game-notice muted" role="status" id="game-notice">${e(s.notification)}</p>`;
const gameChoices=s=>`<div class="choice-grid">${s.options.map((word,i)=>`<button class="choice" data-action="game-answer:${i}"><kbd>${i+1}</kbd>${e(word)}</button>`).join('')}</div>`;
const fallPct=f=>Math.min(100,Math.max(0,(clock()-f.start)/(f.end-f.start)*100));
const fallingWords=s=>s.fall.map(f=>`<span style="--lane:${f.lane};--fall:${fallPct(f)}%">${e(f.word.target)}</span>`).join('');
function intro(s){
 const [, ,desc,i,c]=modes.find(g=>g[0]===s.mode),p=store.get();
 let buttons=button(s.mode==='puzzle'?'Open today’s puzzle':'Start game','game-start:default',{arrow:true});
 if(s.mode==='memory')buttons=[['easy','Easy · 4 pairs'],['medium','Medium · 6 pairs'],['hard','Hard · 8 pairs']].map(([k,l])=>button(l,`game-start:${k}`,{style:k==='easy'?'primary':'secondary'})).join('');
 if(s.mode==='story')buttons=Object.entries(stories).map(([k,v],j)=>button(v.title,`game-start:${k}`,{icon:'book',style:j?'secondary':'primary'})).join('');
 if(s.mode==='boss')buttons=course.units.map((unit,j)=>button(unit.boss,`game-start:${unit.id}`,{icon:j===0||lessons.filter(l=>l.unit===unit).every(l=>isCleared(p,l))?'shield':'lock',disabled:j>0&&!lessons.filter(l=>l.unit===unit).every(l=>isCleared(p,l)),style:j?'secondary':'primary'})).join('');
 if(s.mode==='boss'&&s.arg&&unitMap.has(s.arg))buttons=button(`Challenge ${unitMap.get(s.arg).boss}`,`game-start:${s.arg}`,{icon:'shield'});
 const best=Object.entries(p.highScores).filter(([k])=>k.startsWith(s.mode));
 const recent=Object.entries(p.scoreHistory).filter(([k])=>k.startsWith(s.mode));
 const scores=recent.length?`<details class="score-table"><summary>Personal score table</summary>${recent.map(([key,rows])=>`<table><caption>${e(s.mode==='memory'?key.split('-').at(-1):s.mode==='boss'?unitMap.get(key.slice(5))?.title??'Boss battle':s.title)}</caption><thead><tr><th scope="col">Rank</th><th scope="col">Date</th><th scope="col">${s.mode==='memory'?'Time':'Score'}</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${i+1}</td><td>${e(r.day)}</td><td>${r.score}${s.mode==='memory'?'s':''}</td></tr>`).join('')}</tbody></table>`).join('')}</details>`:'';
 return `<div class="center game-intro">${emblem(i,c,44)}<h1 tabindex="-1" data-game-heading>${s.title}</h1><p class="muted">${desc}</p><div class="actions center-actions">${buttons}</div>${best.length?`<div class="personal-best">${icon('trophy',18)} Personal best ${best.map(([k,v])=>`<span>${e(s.mode==='memory'?`${k.split('-').at(-1)}: ${v}s`:s.mode==='boss'?`${unitMap.get(k.replace('boss-',''))?.title??'Boss'}: ${v} damage`:`${v} pts`)}</span>`).join('')}</div>`:''}${scores}</div>`;
}
function puzzleGrid(s){return `<div class="puzzle-grid" aria-label="Puzzle guesses">${Array.from({length:6},(_,i)=>{const g=s.puzzle.guesses[i],colors=g?puzzleColors(g,s.secret):[];return `<div>${Array.from({length:5},(_,j)=>`<span class="letter ${colors[j]??''}" aria-label="${g?`${g[j]}: ${colors[j]==='hit'?'right place':colors[j]==='near'?'wrong place':'not present'}`:'empty'}">${e(g?.[j]??'')}${colors[j]?`<sup>${colors[j]==='hit'?'✓':colors[j]==='near'?'•':'×'}</sup>`:''}</span>`).join('')}</div>`;}).join('')}</div>`;}
const syllables=w=>w.match(/[^aeiouáéíóúü]*[aeiouáéíóúü]+[^aeiouáéíóúü]*(?=[^aeiouáéíóúü]|$)|.+$/gi)??[w];
export function gameView(s){
 const timer=!!s.started&&['blitz','sprint','falling'].includes(s.mode)&&!s.result;
 let body='';
 if(!s.started)body=intro(s);
 else if(s.result){const r=s.result;body=`<div class="center game-intro">${mascot(r.won?'celebrating':'happy','lesson-pip')}<h1 tabindex="-1" data-game-heading>${r.won?'Nicely played!':'Good run!'}</h1><p class="muted">${s.mode==='memory'?`${r.score}s to match all ${s.count} pairs.`:s.mode==='boss'?r.won?`${e(s.unit.boss)} is defeated!`:`You dealt ${r.score} damage to ${e(s.unit.boss)}.`:`Final score: ${r.score}`}</p><div class="result-extra"><span class="gold">${icon('bolt',19)} +${r.xp} XP</span><span class="cyan">${icon('gem',19)} +${r.gems} gems</span></div><div class="actions center-actions">${button('Play again',`game-start:${s.arg}`,{arrow:true})}${routeButton('Back to games','games',{style:'secondary'})}</div></div>`;}
 else if(s.mode==='blitz'||s.mode==='boss'){
  const isBoss=s.mode==='boss',phase=s.hp<=30?3:s.hp<=65?2:1;
  body=`${isBoss?`<div class="boss-scene ${s.flash}"><div class="boss-face" aria-hidden="true">${['👾','👹','🐲','🤖','🐉'][course.units.indexOf(s.unit)]}</div><div><div class="eyebrow">Phase ${phase}</div><h2>${e(s.unit.boss)}</h2><p lang="${e(course.locale)}">${['¡No puedes pasar!','¡Todavía no!','¡Vamos!'][phase-1]}</p>${bar(s.hp,100,'pink','Boss health')}<small>${s.hp} HP · You have ${s.player} shields</small></div></div>`:''}<div class="eyebrow">${s.combo>=2?`${icon('fire',15)} ${s.combo} combo`:'Choose the translation'}</div><h1 tabindex="-1" data-game-heading>${e(s.word.target)}</h1>${speech(s.word.target)}${gameChoices(s)}${!isBoss?`<div class="actions">${button('+5 seconds','game-power:time',{icon:'clock',style:'secondary',disabled:!s.powers.time})}${button('50/50','game-power:half',{icon:'target',style:'secondary',disabled:!s.powers.half||s.options.length<3})}${button('Skip','game-power:skip',{style:'secondary',disabled:!s.powers.skip})}</div>`:''}${gameNotice(s)}`;
 }else if(s.mode==='memory'){
  body=`<h1 tabindex="-1" data-game-heading>Find the matching pairs</h1><p class="muted">${s.score} / ${s.count} matched · ${s.combo} combo</p><div class="memory-board" style="--cols:${s.count===6?4:4}">${s.cards.map((card,i)=>{const found=s.matched.includes(card.pair),shown=found||s.flipped.includes(i);return `<button class="memory-card ${found?'found':shown?'flipped':''}" aria-label="${shown?e(card.text):`Flip card ${i+1}`}" data-action="game-flip:${i}" ${found||s.lock?'disabled':''}>${shown?e(card.text):icon('spark',21)}${found?icon('check',13):''}</button>`;}).join('')}</div>${gameNotice(s)}`;
 }else if(s.mode==='sprint'){
  body=`<h1 tabindex="-1" data-game-heading>Race the ghost</h1><div class="race-track"><div><span>${icon('flag',18)} You</span>${bar(s.player,100,'mint','Your track position')}</div><div id="ghost-meter"><span>👻 Ghost</span>${bar(s.ghost,100,'lavender','Ghost track position')}</div></div><h2>Build the Spanish for “${e(s.word.source)}”</h2><div class="built-line">${s.built.map(i=>button(s.tiles[i],`game-tile:${i}`,{style:'secondary'})).join('')||'<span>Tap words to build your answer</span>'}</div><div class="tile-bank">${s.tiles.map((w,i)=>button(w,`game-tile:${i}`,{style:'secondary',disabled:s.built.includes(i)})).join('')}</div>${button('Check sentence','game-submit',{arrow:true,disabled:!s.built.length})}${gameNotice(s)}`;
 }else if(s.mode==='falling'){
  body=`<h1 tabindex="-1" data-game-heading>Catch the translations</h1><p class="muted">Type the English translation of any falling word, then press Enter.</p><div class="falling-board" id="falling-board" aria-label="Falling Spanish words">${fallingWords(s)}</div><form class="game-form" data-game-form><label class="sr-only" for="game-input">English translation</label><input id="game-input" data-input="game" autocomplete="off" placeholder="Type a translation…" value="${e(s.draft)}"><button class="btn primary" type="submit">Catch ${icon('arrow',18)}</button></form>${gameNotice(s)}`;
 }else if(s.mode==='story'){
  const v=s.story.scenes[s.scene];
  body=`<h1 tabindex="-1" data-game-heading>${e(v.ending??s.story.title)}</h1><p class="muted">${e(v.ending?v.text:s.story.intro)}</p>${v.ending?`${mascot('happy','lesson-pip')}${button('Finish adventure','game-submit',{arrow:true})}`:`<div class="story-dialogue"><span aria-hidden="true">${v.avatar}</span><div><small>${e(v.npc)}</small><p lang="${e(course.locale)}">${e(v.text)}</p>${s.hint?`<small>${e(v.translation)}</small>`:''}</div>${speech(v.text)}</div><h2>${e(v.question)}</h2><div class="choice-grid">${v.choices.map(([text],i)=>`<button class="choice" data-action="game-answer:${i}">${e(text)}</button>`).join('')}</div>${button(s.hint?'Hint revealed':'Ask Pip · 3 gems','game-hint',{style:'secondary',icon:'gem',disabled:s.hint})}`}${gameNotice(s)}`;
 }else if(s.mode==='puzzle'){
  const complete=s.puzzle.done;
  body=`<h1 tabindex="-1" data-game-heading>Guess the Spanish word</h1><p class="muted">Six guesses. Five letters. Accents are optional.</p>${puzzleGrid(s)}${complete?`<p class="muted">Today’s word is <b lang="${e(course.locale)}">${e(s.secret)}</b> (${e(words.find(w=>normalize(w.target)===s.secret)?.source??'')}). A new puzzle arrives tomorrow.</p>${button('Copy result','game-share',{icon:'flag',style:'secondary'})}`:`<form class="game-form" data-game-form><label class="sr-only" for="game-input">Your five-letter guess</label><input id="game-input" data-input="game" autocomplete="off" placeholder="Five letters…" maxlength="8" value="${e(s.draft)}"><button class="btn primary" type="submit">Guess ${icon('arrow',18)}</button></form>`}${gameNotice(s)}`;
 }else if(s.mode==='karaoke'){
  const phrase=s.phrases[s.index];let syllableIdx=0;
  body=`<div class="eyebrow">PHRASE ${s.index+1} OF ${s.phrases.length}</div><h1 tabindex="-1" data-game-heading>Say it in rhythm</h1><div class="karaoke-phrase" lang="${e(course.locale)}">${phrase.split(' ').map((w,i)=>`<span class="${s.wordsHeard[i]===true?'mint':s.wordsHeard[i]===false?'pink':''}">${syllables(w).map(syl=>`<b class="${s.progress>=syllableIdx++?'lit':''}">${e(syl)}</b>`).join('')}${s.wordsHeard[i]===true?icon('check',15):s.wordsHeard[i]===false?icon('x',15):''}</span>`).join(' ')}</div><p class="muted">${e(words.find(w=>w.target===phrase)?.source??'')}</p><div class="actions">${button('Play rhythm','game-rhythm',{icon:'volume',style:'secondary'})}${button(s.recording?'Listening…':'Tap to speak','game-record',{icon:'mic',disabled:s.recording})}${button(s.wordsHeard.length?'Next phrase':'Can’t speak now','game-submit',{style:'ghost',disabled:s.recording})}</div>${s.recording?'<div class="waveform" aria-label="Listening">'+Array.from({length:12},(_,i)=>`<i style="--i:${i}"></i>`).join('')+'</div>':''}${gameNotice(s)}`;
 }
 return `<main class="lesson-screen game-screen"><div class="lesson-top">${close('game-exit','Leave game')}<span class="eyebrow">${icon('game',18)} ${e(s.title)}</span>${timer?`<span class="game-clock" id="game-timer">${timeText(Math.max(0,(s.ends-clock()+999)/1000))}</span>`:''}</div><div class="lesson-body game-body">${timer?`<div id="game-live" class="game-live muted">${s.mode==='falling'?`${s.lives} lives · ${s.score} cleared`:s.mode==='sprint'?`Ghost: ${s.ghost}%`:`${s.score} points`}</div>`:''}${body}</div></main>`;
}
function quizAnswer(s,index,ctx){
 const choice=s.options[index];if(choice===undefined)return;const right=checkAnswer(choice,[s.word.source,...s.word.alternates],false)!=='wrong';
 recordAttempt([s.word.id],`review:${s.word.id}`,right?'correct':'wrong',false);
 if(right){s.combo++;s.best=Math.max(s.best,s.combo);s.score+=s.mode==='blitz'?Math.min(3,1+Math.floor(s.combo/5)):1;s.notification=`✓ ${s.word.target} · ${s.word.source}`;sound('correct',s.combo);}
 else{s.combo=0;s.notification=`✕ ${s.word.target} · ${s.word.source}`;sound('wrong');}
 if(s.mode==='boss'){if(right){s.hp=Math.max(0,s.hp-(s.hp<=30?13:16)-Math.min(s.combo,4));s.flash='hit';}else{s.player--;s.flash='miss';}if(s.hp<=0||s.player<=0){finish(s,ctx,s.hp<=0);return;}}
 Object.assign(s,questionFrom(s.mode==='boss'?s.pool:s.score>=8?quizPool():easyPool(),s));ctx.render('game-heading');
}
export function gameAction(s,a,ctx){
 if(!s)return;const [action,arg]=a.split(':');
 if(action==='game-exit'){if(!s.started||s.result||s.mode==='puzzle'&&s.puzzle.done){ctx.leave('games');return;}ctx.modal('Leave this game?','Your current round will end. Saved scores and rewards stay with you.',`${button('Keep playing','close-modal')}${button('Leave','game-leave',{style:'secondary'})}`);return;}
 if(action==='game-leave'){ctx.leave('games');return;}
 if(action==='game-start'){if(s.mode==='boss'&&arg!=='unit-1'&&(!unitMap.has(arg)||!lessons.filter(l=>l.unit.id===arg).every(l=>isCleared(store.get(),l)))){ctx.toast('Finish the unit to unlock that boss.');return;}start(s,arg,ctx);if(s.mode==='falling'||s.mode==='puzzle')document.getElementById('game-input')?.focus();return;}
 if(!s.started||s.result)return;
 if(action==='game-share'&&s.mode==='puzzle'){
  const won=s.puzzle.guesses.includes(s.secret),grid=s.puzzle.guesses.map(g=>puzzleColors(g,s.secret).map(c=>({hit:'🟩',near:'🟨',miss:'⬛'})[c]).join('')).join('\n'),text=`Wordwild · ${s.puzzle.day} · ${won?s.puzzle.guesses.length:'X'}/6\n${grid}`;
  if(navigator.clipboard)navigator.clipboard.writeText(text).then(()=>ctx.toast('Result copied!')).catch(()=>ctx.modal('Your puzzle result',text));else ctx.modal('Your puzzle result',text);return;
 }
 if(action==='game-power'&&s.mode==='blitz'){
  if(!s.powers[arg])return;s.powers[arg]=false;
  if(arg==='time')s.ends+=5000;if(arg==='half')s.options=shuffle([s.word.source,s.options.find(o=>normalize(o)!==normalize(s.word.source))]);if(arg==='skip')Object.assign(s,questionFrom(s.score>=8?quizPool():easyPool(),s));ctx.render(`game-power:${arg}`);return;
 }
 if(action==='game-answer'){
  if(s.mode==='blitz'||s.mode==='boss'){quizAnswer(s,+arg,ctx);return;}
  if(s.mode==='story'){
   const v=s.story.scenes[s.scene],choice=v.choices?.[+arg];if(!choice)return;if(choice[2]){s.combo++;s.score+=3;s.best=Math.max(s.best,s.combo);s.notification='✓ The conversation flows.';sound('correct',s.combo);}else{s.misses++;s.combo=0;s.notification='✕ The conversation takes a detour.';sound('wrong');}s.scene=choice[1];s.hint=false;ctx.render('game-heading');return;
  }
 }
 if(action==='game-hint'&&s.mode==='story'){const p=store.get();if(s.hint)return;if(p.gems<3){ctx.toast('A hint costs 3 gems.');return;}store.update({gems:p.gems-3});s.hint=true;ctx.render('game-hint');return;}
 if(action==='game-flip'&&s.mode==='memory'){
  const idx=+arg,card=s.cards[idx];if(!card||s.lock||s.matched.includes(card.pair)||s.flipped.includes(idx))return;s.flipped.push(idx);if(card.lang==='es')speak(card.text,false,course.locale);
  if(s.flipped.length===2){const [i,j]=s.flipped;if(s.cards[i].pair===s.cards[j].pair){s.matched.push(card.pair);s.flipped=[];s.score++;s.combo++;s.best=Math.max(s.best,s.combo);s.notification=`✓ Match! ${s.combo} in a row`;recordAttempt([card.word.id],`review:${card.word.id}`,'correct',false);sound('correct',s.combo);if(s.score===s.count){finish(s,ctx);return;}}
   else{s.lock=true;s.combo=0;s.notification='✕ Not a pair';sound('wrong');s.answerTimer=setTimeout(()=>{s.lock=false;s.flipped=[];ctx.render(`game-flip:${idx}`);},650);}}
  ctx.render(`game-flip:${idx}`);return;
 }
 if(action==='game-tile'&&s.mode==='sprint'){const i=+arg;if(!s.tiles[i])return;s.built=s.built.includes(i)?s.built.filter(x=>x!==i):[...s.built,i];ctx.render();return;}
 if(action==='game-rhythm'&&s.mode==='karaoke'){speak(s.phrases[s.index],true);animateKaraoke(s,ctx);return;}
 if(action==='game-record'&&s.mode==='karaoke'){
  s.recording=true;s.notification='';s.recognition?.abort();s.recognition=recognize({onResult:r=>{const received=normalize(r[0]?.text??'').split(' '),expected=normalize(s.phrases[s.index]).split(' ');s.wordsHeard=expected.map((w,i)=>checkAnswer(received[i]??'',[w],true)!=='wrong');s.confidence=r[0]?.confidence??0;s.notification=`${s.wordsHeard.filter(Boolean).length}/${expected.length} words matched · ${Math.round(s.confidence*100)}% confidence`;s.recording=false;ctx.render('game-submit');},onError:msg=>{s.notification=msg;s.recording=false;ctx.render('game-submit');},onEnd:()=>{if(s.recording){s.recording=false;ctx.render();}}});if(s.recognition)animateKaraoke(s,ctx);else ctx.render('game-submit');return;
 }
 if(action!=='game-submit')return;
 if(s.mode==='sprint'&&s.built.length){const right=checkAnswer(s.built.map(i=>s.tiles[i]).join(' '),[s.word.target],false)!=='wrong';if(right){s.combo++;s.best=Math.max(s.best,s.combo);s.score++;s.player=Math.min(100,s.player+16+(s.combo>=3?5:0));s.notification='✓ Speed boost!';sound('correct',s.combo);if(s.player>=100){finish(s,ctx,true);return;}addSprintWord(s);}else{s.combo=0;s.notification=`✕ Try: ${s.word.target}`;sound('wrong');s.built=[];}ctx.render('game-heading');}
 if(s.mode==='falling'&&s.draft.trim()){
  const hit=s.fall.find(f=>checkAnswer(s.draft,[f.word.source,...f.word.alternates])!=='wrong');if(hit){s.fall=s.fall.filter(f=>f!==hit);s.score++;s.combo++;s.best=Math.max(s.best,s.combo);s.notification=`✓ ${hit.word.target} · ${hit.word.source}`;recordAttempt([hit.word.id],`review:${hit.word.id}`,'correct',false);sound('correct',s.combo);}else{s.notification='✕ No falling word matches yet.';sound('wrong');}s.draft='';ctx.render();document.getElementById('game-input')?.focus();}
 if(s.mode==='story'&&s.story.scenes[s.scene].ending)finish(s,ctx,true);
 if(s.mode==='puzzle'&&!s.puzzle.done){
  const value=normalize(s.draft);if(!/^\p{L}{5}$/u.test(value)){s.notification='Enter exactly five letters.';ctx.render();document.getElementById('game-input')?.focus();return;}
  const guesses=[...s.puzzle.guesses,value],won=value===s.secret,done=won||guesses.length===6;s.puzzle={...s.puzzle,guesses,done};s.draft='';s.notification=won?'✓ You found it!':done?'That’s all six guesses.':'Guess added.';store.update({puzzle:s.puzzle});
  const progress=store.get(),claimKey=`puzzle:${s.puzzle.day}`;
  if(done&&!progress.claimed.includes(claimKey)){
   store.update({claimed:[...progress.claimed,claimKey]});
   reward({xp:won?13:5,gems:won?9:2,game:'puzzle',score:won?7-guesses.length:0,ms:clock()-s.started});
  }
  sound(won?'win':'correct');ctx.render(done?'game-share':undefined);if(!done)document.getElementById('game-input')?.focus();
 }
 if(s.mode==='karaoke'&&!s.recording){s.score+=s.wordsHeard.filter(Boolean).length;if(s.index>=s.phrases.length-1){finish(s,ctx,s.score>0);return;}s.index++;s.wordsHeard=[];s.progress=-1;s.notification='';clearTimeout(s.answerTimer);ctx.render('game-heading');}
}
function animateKaraoke(s,ctx){clearTimeout(s.answerTimer);const length=s.phrases[s.index].split(' ').flatMap(syllables).length;s.progress=-1;const step=()=>{s.progress++;ctx.render(s.recording?undefined:'game-rhythm');if(s.progress<length-1)s.answerTimer=setTimeout(step,350);};step();}
export function stopGame(s){if(!s)return;clearInterval(s.timer);clearTimeout(s.answerTimer);if(s.recognition){s.recognition.onend=null;s.recognition.onerror=null;s.recognition.abort();}}
