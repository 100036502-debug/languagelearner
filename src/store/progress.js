import {advanceStreak, dayKey, dayNumber, HEART_TIME, levelFromXP, localDay, loseHeart, regenerate, schedule} from '../lib/logic.js';
const KEY='wordwild:progress:v1',ACTIVE='wordwild:active-course';
let active='en-es';
try{active=localStorage.getItem(ACTIVE)??active;}catch{}
export const selectedCourse=()=>active;
const progressKey=()=>active==='en-es'?KEY:`${KEY}:${active}`;
export const localStorageAdapter={load(){try{return JSON.parse(localStorage.getItem(progressKey())??'null');}catch{return null;}},save(data){try{localStorage.setItem(progressKey(),JSON.stringify(data));}catch{/* Private mode can disable writes. */}}};
export const defaults=()=>({version:1,xp:0,gems:100,hearts:5,heartAnchor:Date.now(),streak:0,lastDay:null,freezes:0,amulet:false,boostUntil:0,lessons:{},bosses:{},history:[],days:{},cards:{},mistakes:{},inventory:[],chests:[],claimed:[],highScores:{},scoreHistory:{},games:{},friends:[],reactions:[],puzzle:null,placed:0,league:{week:null,tier:0},onboarded:false,settings:{theme:'dark',sound:true,volume:60,music:false,unlimited:false,streakVisible:true,goal:5,reason:'For fun',reminders:false,reminderTime:'18:00',snoozedUntil:0,outfit:'trail',name:'Explorer',language:'en-es',tint:'lavender',soundPack:'chime',frame:'plain'}});
const record=x=>x&&typeof x==='object'&&!Array.isArray(x);
const finite=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
const dateKey=k=>typeof k==='string'&&/^\d{4}-\d\d-\d\d$/.test(k)&&Number.isFinite(dayNumber(k))&&dayKey(dayNumber(k))===k;
export function restore(raw){
 if(!record(raw)||raw.version!==1)throw new Error('Not a Wordwild progress file.');
 const base=defaults();
 for(const k of ['xp','gems','hearts','heartAnchor','streak','freezes','boostUntil','placed'])if(finite(raw[k]))base[k]=Math.floor(raw[k]);
 base.hearts=Math.min(5,base.hearts);base.freezes=Math.min(2,base.freezes);base.placed=Math.min(2,base.placed);
 if(dateKey(raw.lastDay))base.lastDay=raw.lastDay;
 for(const k of ['onboarded','amulet'])base[k]=raw[k]===true;
 for(const k of ['inventory','chests','claimed','friends','reactions'])if(Array.isArray(raw[k]))base[k]=raw[k].filter(v=>typeof v==='string');
 for(const k of ['lessons','bosses','games','highScores'])if(record(raw[k]))base[k]=Object.fromEntries(Object.entries(raw[k]).filter(([,v])=>finite(v)));
 if(record(raw.days))base.days=Object.fromEntries(Object.entries(raw.days).filter(([k,v])=>dateKey(k)&&record(v)&&['xp','combo','perfect','minutes','lessons'].every(n=>finite(v[n]))));
 if(record(raw.cards))base.cards=Object.fromEntries(Object.entries(raw.cards).filter(([,v])=>record(v)&&['ease','interval','repetitions','due'].every(n=>finite(v[n]))));
 if(record(raw.mistakes))base.mistakes=Object.fromEntries(Object.entries(raw.mistakes).filter(([,v])=>finite(v)));
 if(record(raw.scoreHistory))base.scoreHistory=Object.fromEntries(Object.entries(raw.scoreHistory).filter(([k,v])=>/^[a-z0-9-]+$/.test(k)&&Array.isArray(v)).map(([k,v])=>[k,v.filter(x=>record(x)&&dateKey(x.day)&&finite(x.score)).slice(0,5)]));
 if(Array.isArray(raw.history))base.history=raw.history.filter(v=>record(v)&&dateKey(v.day)&&typeof v.lessonId==='string'&&['xp','combo','accuracy','ms','hour'].every(n=>finite(v[n]))).slice(-365);
 if(record(raw.league)&&dateKey(raw.league.week)&&Number.isInteger(raw.league.tier))base.league={week:raw.league.week,tier:Math.max(0,Math.min(4,raw.league.tier))};
 if(record(raw.puzzle)&&dateKey(raw.puzzle.day)&&Array.isArray(raw.puzzle.guesses))base.puzzle={day:raw.puzzle.day,guesses:raw.puzzle.guesses.filter(x=>typeof x==='string'&&/^\p{L}{5}$/u.test(x)).slice(0,6),done:raw.puzzle.done===true};
 if(record(raw.settings))for(const k of Object.keys(base.settings))if(typeof raw.settings[k]===typeof base.settings[k])base.settings[k]=typeof raw.settings[k]==='string'?raw.settings[k].slice(0,50):raw.settings[k];
 return base;
}
export function createProgressStore(adapter=localStorageAdapter){
 let data;try{data=restore(adapter.load());}catch{data=defaults();}
 let state={getState:()=>data,setState:(next)=>{data=next;}};
 const write=(next)=>{state.setState(next,true);adapter.save(next);return next;};
 return {
  get:()=>state.getState(),
  update(fn){const previous=state.getState(),patch=typeof fn==='function'?fn(previous):fn;return write({...previous,...patch});},
  replace(raw){return write(restore(raw));},reset(){return write(defaults());},
  settings(next){return this.update(p=>({settings:{...p.settings,...next}}));},
  useStateDriver(driver){driver.setState(state.getState(),true);state=driver;},
 };
}
export const store=createProgressStore();
export function switchProgress(id){
 active=id;
 try{localStorage.setItem(ACTIVE,id);}catch{}
 let p;try{p=restore(localStorageAdapter.load());}catch{p=defaults();}
 p.settings.language=id;return store.replace(p);
}
export const dayStats=(p,day=localDay())=>p.days[day]??{xp:0,combo:0,perfect:0,minutes:0,lessons:0};
export const questList=[{id:'xp',label:'Earn 50 XP',hint:'Earn XP in lessons and games.',goal:50,icon:'bolt',color:'gold'},{id:'combo',label:'Get a 10 combo',hint:'Answer 10 questions in a row.',goal:10,icon:'target',color:'pink'},{id:'perfect',label:'Finish 3 perfect lessons',hint:'Finish a lesson without a mistake.',goal:3,icon:'shield',color:'mint'}];
export const refreshHearts=(now=Date.now())=>{const p=store.get(),h=regenerate(p,now);return p.hearts!==h.hearts?store.update(h):p;};
export const heartDelay=(p,now=Date.now())=>Math.max(0,HEART_TIME-(now-p.heartAnchor));
export function effectiveStreak(p,today=localDay()){
 if(!p.lastDay)return 0;const gap=dayNumber(today)-dayNumber(p.lastDay);return gap<=1||advanceStreak(p,today).streak>1?p.streak:0;
}
export function recordAttempt(wordIds,id,result,penalty=true){
 const now=Date.now();return store.update(p=>{
  const cards={...p.cards},mistakes={...p.mistakes};for(const w of wordIds)cards[w]=schedule(cards[w],result==='wrong'?1:result==='typo'?3:5,now);
  if(result==='wrong')mistakes[id]=now;
  return {cards,mistakes,...(result==='wrong'&&penalty&&!p.settings.unlimited?loseHeart(p,now):{})};
 });
}
export function reward({xp=0,gems=0,combo=0,lessonId=null,bossId=null,accuracy=0,ms=0,practice=false,game=null,score=null}){
 const p=store.get(),now=new Date(),day=localDay(now),stats=dayStats(p,day); const streak=advanceStreak(p,day),milestone=streak.streak&&[7,30,100,365].includes(streak.streak);
 xp=Math.max(0,Math.round(xp*(p.boostUntil>+now?2:1)));gems+=milestone?streak.streak===7?15:30:0;
 const lowWins=game?.startsWith('memory'),scored=game&&finite(score);
 const ranks=scored?[...(p.scoreHistory[game]??[]),{day,score}].sort((a,b)=>lowWins?a.score-b.score:b.score-a.score).slice(0,5):null;
 const patch={xp:p.xp+xp,gems:p.gems+gems,...streak,
  days:{...p.days,[day]:{xp:stats.xp+xp,combo:Math.max(stats.combo,combo),perfect:stats.perfect+(lessonId&&accuracy===1?1:0),minutes:stats.minutes+ms/60000,lessons:stats.lessons+(lessonId?1:0)}},
  history:lessonId?[...p.history,{lessonId,day,accuracy,combo,xp,ms,hour:now.getHours()}].slice(-365):p.history,
  lessons:lessonId&&!practice?{...p.lessons,[lessonId]:(p.lessons[lessonId]??0)+1}:p.lessons,
  bosses:bossId?{...p.bosses,[bossId]:(p.bosses[bossId]??0)+1}:p.bosses,
  hearts:practice?Math.min(5,p.hearts+1):p.hearts,
  games:game?{...p.games,[game]:(p.games[game]??0)+1}:p.games,
 };
 if(scored){const prior=p.highScores[game]??score;patch.highScores={...p.highScores,[game]:(lowWins?Math.min:Math.max)(prior,score)};patch.scoreHistory={...p.scoreHistory,[game]:ranks};}
 store.update(patch);
 return {xp,gems,accuracy,combo,ms,level:levelFromXP(p.xp+xp),levelUp:levelFromXP(p.xp+xp)>levelFromXP(p.xp),milestone,streak:streak.streak??p.streak};
}
export const shopItems=[
 {id:'freeze',title:'Streak freeze',description:'Keep your streak through one missed day. Equip up to two.',cost:35,icon:'snow',color:'blue'},
 {id:'hearts',title:'Heart refill',description:'Refill all five hearts and get back on the trail.',cost:25,icon:'heart',color:'pink'},
 {id:'boost',title:'Double XP',description:'Double your earned XP for the next 15 minutes.',cost:45,icon:'bolt',color:'gold'},
 {id:'amulet',title:'Weekend amulet',description:'Protect your streak through one missed weekend.',cost:55,icon:'shield',color:'mint'},
 {id:'repair',title:'Streak repair',description:'Restore a recently broken streak (within three days).',cost:60,icon:'fire',color:'gold'},
 {id:'ranger',title:'Ranger hat',description:'A jaunty field hat for Pip, your trail buddy.',cost:70,icon:'mountain',color:'mint'},
 {id:'party',title:'Party hat',description:'Pip is always ready for a little celebration.',cost:90,icon:'sparkles',color:'pink'},
 {id:'forest',title:'Forest theme',description:'Moss-green highlights for your whole adventure.',cost:65,icon:'leaf',color:'mint'},
 {id:'arcade',title:'Arcade sound pack',description:'An alternate set of synthesized feedback sounds.',cost:55,icon:'volume',color:'blue'},
 {id:'gold-frame',title:'Golden profile frame',description:'An elegant amber ring for your profile.',cost:80,icon:'crown',color:'gold'},
];
export function buy(id){const p=store.get(),item=shopItems.find(i=>i.id===id);if(!item)return 'Item unavailable.';
 if(p.gems<item.cost)return 'Not quite enough gems yet.';
 const patch={gems:p.gems-item.cost}, now=Date.now();
 if(id==='freeze'){if(p.freezes>=2)return 'You already have two freezes equipped.';patch.freezes=p.freezes+1;}
 else if(id==='hearts'){if(p.hearts===5)return 'Your hearts are already full.';patch.hearts=5;patch.heartAnchor=now;}
 else if(id==='boost')patch.boostUntil=Math.max(now,p.boostUntil)+900000;
 else if(id==='amulet'){if(p.amulet)return 'You already have an active amulet.';patch.amulet=true;}
 else if(id==='repair'){const day=localDay(),gap=dayNumber(day)-dayNumber(p.lastDay);if(effectiveStreak(p,day)||gap<2||gap>3||!p.streak)return 'There is no recent streak to repair.';patch.lastDay=dayKey(dayNumber(day)-1);}
 else{if(p.inventory.includes(id))return 'Already in your inventory.';patch.inventory=[...p.inventory,id];const key=id==='arcade'?'soundPack':id==='forest'?'tint':id==='gold-frame'?'frame':'outfit';patch.settings={...p.settings,[key]:id};}
 store.update(patch);return `${item.title} ${id==='freeze'?'equipped':'unlocked'}!`;
}
