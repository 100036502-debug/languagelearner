import {sidebar,mobileNav,stats,icon,e,button,routeButton,bar,emblem,mascot,speech,week,close} from './components/ui.js';
import {course,catalog,defaultCourseId,ensureCourse,useCourse,lessons,lessonMap,unitMap,nextLesson,isCleared,unlocked} from './data/course.js';
import {botFriends,refreshLeague,simulatedLeaderboard,weekStart} from './data/social.js';
import {getBadges} from './data/achievements.js';
import {store,selectedCourse,switchProgress,dayStats,questList,buy,effectiveStreak,refreshHearts,heartDelay} from './store/progress.js';
import {levelFromXP,localDay,stableHash} from './lib/logic.js';
import {music,sound,speak} from './lib/audio.js';
import {learnPage} from './features/learn.js';
import {calendar,practicePage,profilePage,questsPage,settingsPage,shopPage,vocabularyPage,vocabularyRows,leaderboardPage,friendsPage} from './features/pages.js';
import {createSession,lessonAction,lessonView,onboarding} from './features/lesson.js';
import {createGame,gameAction,gameHub,gameView,stopGame} from './features/games.js';

export async function loadActiveCourse(){
 const id=selectedCourse();if(id===defaultCourseId)return;
 try{if(await ensureCourse(id)){useCourse(id);return;}}catch{}
 useCourse(defaultCourseId);switchProgress(defaultCourseId);
}

export function mountApp(root=document.getElementById('app'),{renderSurface=(target,markup,_scene)=>{target.innerHTML=markup;}}={}){
 const shell=document.createElement('div');shell.id='shell';
 const dialog=document.createElement('dialog');dialog.id='modal';dialog.className='modal';dialog.setAttribute('aria-labelledby','modal-title');
 const toastNode=document.createElement('div');toastNode.className='toast';toastNode.setAttribute('role','status');
 root.replaceChildren(shell,dialog,toastNode);
 let page='',detail='',scrollUnit=0,more=false,lesson=null,onboard=-1,game=null,toastTimer,imported=null;
 let daySeen=localDay(),reminderShown='',vocab={filter:'all',query:'',limit:36};
 let badgeSnapshot=Object.fromEntries(getBadges(store.get()).map(b=>[b.title,b.tier]));
 const mobile=matchMedia('(max-width: 720px)'),deviceTheme=matchMedia('(prefers-color-scheme: dark)');
 const reasonChoices=['For fun','For travel','For family','For work or school'];
 const simplePages={practice:practicePage,quests:questsPage,shop:shopPage,profile:profilePage,settings:settingsPage,leaderboard:leaderboardPage,friends:friendsPage,games:gameHub};
 const applyTheme=()=>{const s=store.get().settings;document.documentElement.dataset.theme=s.theme==='system'?deviceTheme.matches?'dark':'light':s.theme;document.documentElement.dataset.tint=s.tint;document.querySelector('meta[name=theme-color]').setAttribute('content',document.documentElement.dataset.theme==='light'?'#faf8ff':'#151423');};
 const chooseAction=(a)=>Array.from(shell.querySelectorAll('[data-action]')).find(el=>el.dataset.action===a&&!el.disabled);
 const ctx={render,leave,toast,modal,hasModal:()=>dialog.open};
 function render(focus){
  const p=refreshHearts(),selected=document.activeElement;
  const focusAction=selected?.dataset?.action,focusInput=selected?.dataset?.input??null,range=typeof selected?.selectionStart==='number'?[selected.selectionStart,selected.selectionEnd]:null;
  applyTheme();
  if(lesson||onboard>=0||game){
   const content=lesson?lessonView(lesson):onboard>=0?onboarding(onboard,p.settings):gameView(game);
   // Keep the sticky progress element in the active lesson so widths transition between exercises.
   const oldProgress=shell.querySelector('.lesson-top>.meter'),oldValue=oldProgress?.getAttribute('aria-valuenow');
   renderSurface(shell,content,lesson?'lesson':game?`game-${game.mode}`:'onboarding');
   const count=shell.querySelector('[data-count-xp]');
   if(count&&focus==='question'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const goal=Number(count.dataset.countXp),start=performance.now();
    const step=now=>{if(!count.isConnected)return;const t=Math.min(1,(now-start)/550);count.textContent='+'+Math.floor(goal*(1-(1-t)**3));if(t<1)requestAnimationFrame(step);};
    requestAnimationFrame(step);
   }
   const newProgress=shell.querySelector('.lesson-top>.meter');
   if(newProgress&&oldProgress&&oldValue!==newProgress.getAttribute('aria-valuenow')&&oldProgress.getAttribute('aria-valuemax')===newProgress.getAttribute('aria-valuemax')){
    const line=newProgress.firstElementChild,target=line.style.getPropertyValue('--pct');line.style.setProperty('--pct',oldProgress.firstElementChild.style.getPropertyValue('--pct'));
    requestAnimationFrame(()=>requestAnimationFrame(()=>{if(line.isConnected)line.style.setProperty('--pct',target);}));
   }
  }else{
   const body=page==='learn'?learnPage(p):page==='vocabulary'?vocabularyPage(p,vocab.filter,vocab.query,vocab.limit):(simplePages[page]??learnPage)(p);
   renderSurface(shell,`<a class="skip btn primary" href="#main-content">Skip to content</a>${sidebar(page,p,levelFromXP(p.xp),more)}<div class="workspace"><div class="mobile-top"><a class="brand" href="#/learn"><img src="/assets/icon.svg" width="30" height="30" alt=""><span>wordwild<span class="brand-dot">.</span></span></a>${stats(p)}</div><main id="main-content" tabindex="-1" class="content">${body}</main></div>${more&&mobile.matches?'<button type="button" class="nav-curtain" aria-label="Close navigation" data-action="more"></button>':''}${mobileNav(page,more)}`,page);
  }
  if(!dialog.open){
   let target;if(focus==='question')target=shell.querySelector('[data-question]');else if(focus==='game-heading')target=shell.querySelector('[data-game-heading]');else if(focus==='first')target=shell.querySelector('main h1');else if(focus)target=chooseAction(focus);
   else if(focusInput)target=Array.from(shell.querySelectorAll('[data-input]')).find(el=>el.dataset.input===focusInput);else if(focusAction)target=chooseAction(focusAction);
   if(target&&!target.matches('a,button,input,select,textarea,[tabindex]'))target.setAttribute('tabindex','-1');
   if(target){target.focus({preventScroll:true});if(range&&focusInput&&target.matches('input[type=text],input[type=search],input:not([type])'))target.setSelectionRange(...range);}
  }
 }
 function readRoute(){
  const raw=location.hash.replace(/^#\/?/,'')||'learn'; if(raw==='main-content')return null;
  const [path,query]=raw.split('?'),[name,sub='']=path.split('/'); const resolved=name==='learn'||name==='vocabulary'||Object.hasOwn(simplePages,name)?name:'learn';
  return {name:resolved,detail:sub,unit:Number(new URLSearchParams(query).get('unit'))||0};
 }
 function routeChange(initial=false){
  const next=readRoute();if(!next)return;
  if((!initial&&page===next.name&&detail===next.detail&&scrollUnit===next.unit)&&!lesson&&onboard<0)return;
  stopGame(game);game=null;stopLesson();lesson=null;onboard=-1;more=false;dismiss(false);
  page=next.name;detail=next.detail;scrollUnit=next.unit;
  if(page==='leaderboard'||page==='friends')refreshLeague();
  if(page==='games'&&detail){const [mode,arg]=detail.split(':');game=createGame(mode,arg);}
  window.scrollTo(0,0);render(initial?undefined:game?'game-heading':'first');
  if(page==='learn'&&scrollUnit>0&&scrollUnit<=course.units.length)requestAnimationFrame(()=>document.getElementById(`trail-unit-${scrollUnit}`)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
  document.title=({learn:'Learning path',vocabulary:'Vocabulary',leaderboard:'Leaderboard'}[page]??page[0].toUpperCase()+page.slice(1))+' · Wordwild';
 }
 function stopLesson(){if(lesson?.recognition){lesson.recognition.onend=null;lesson.recognition.onerror=null;lesson.recognition.abort();}if(window.speechSynthesis?.speaking)window.speechSynthesis.cancel();}
 function leave(route='learn'){
  const same=(readRoute()?.name===route&&(!detail||page!==route));stopLesson();stopGame(game);lesson=null;game=null;onboard=-1;dismiss(false);
  if(!same){location.hash=`/${route}`;return;}
  render('first');if(route==='learn'){const active=nextLesson(store.get()),id=active?.unit.id;if(id&&id!=='unit-1')requestAnimationFrame(()=>document.getElementById(`trail-${id}`)?.scrollIntoView());}else window.scrollTo(0,0);
 }
 let previousFocus;
 function modal(heading,body,actions=button('Got it','close-modal')){showDialog(heading,`<p class="modal-text">${e(body)}</p>`,actions);}
 function showDialog(heading,inner,actions){if(!dialog.open)previousFocus=document.activeElement;dialog.innerHTML=`<div class="modal-head"><h2 id="modal-title">${e(heading)}</h2>${close('close-modal')}</div><div class="modal-inner">${inner}</div>${actions?`<div class="actions modal-actions">${actions}</div>`:''}`;if(!dialog.open)dialog.showModal();dialog.querySelector('.modal-actions button:not([disabled]),.modal-actions a')?.focus();}
 function dismiss(focus=true){if(dialog.open)dialog.close();if(focus&&previousFocus?.isConnected)previousFocus.focus();}
 function toast(msg,type=''){toastNode.innerHTML=`${icon(type==='reward'?'sparkles':'check',19)}<span>${e(msg)}</span>`;toastNode.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastNode.classList.remove('visible'),3600);}
 function badgeCheck(){const badges=getBadges(store.get()),unlocked=badges.filter(b=>b.tier>(badgeSnapshot[b.title]??0));badgeSnapshot=Object.fromEntries(badges.map(b=>[b.title,b.tier]));if(unlocked.length)toast(`${unlocked[0].title} badge ${unlocked.length>1?`and ${unlocked.length-1} more `:''}unlocked!`,'reward');}
 function doLesson(kind,id){stopLesson();lesson=createSession(kind,id);onboard=-1;dismiss(false);window.scrollTo(0,0);render('question');}
 const heartTimeText=p=>{const minutes=Math.ceil(heartDelay(p)/60000);return `${Math.floor(minutes/60)}h ${minutes%60}m`;};
 function heartModal(){const p=refreshHearts();showDialog(p.settings.unlimited?'Unlimited hearts':`${p.hearts} / 5 hearts`,`<div class="modal-hearts">${Array.from({length:5},(_,i)=>`<span class="${i<p.hearts||p.settings.unlimited?'pink':'muted'}">${icon('heart',30)}</span>`).join('')}</div><p class="muted">${p.settings.unlimited?'Mistakes don’t cost hearts. You can change this in Settings.':p.hearts>=5?'Your hearts are full. You’re ready to go!':`Next heart in <strong data-heart-countdown>${heartTimeText(p)}</strong>. Earn a heart from practice or refill in the shop.`}</p>`,`${button('Practice now','practice:review',{arrow:true})}${routeButton('Visit shop','shop',{style:'secondary'})}`);}
 function streakModal(){const p=store.get(),risk=effectiveStreak(p)&&p.lastDay!==localDay();showDialog('Streak calendar',`<div class="streak-main"><div class="flame-tile">${icon('fire',33)}</div><div><strong>${effectiveStreak(p)} day streak</strong><p>${p.freezes}/2 freezes equipped</p></div>${risk?mascot('sleeping','streak-pip'):''}</div>${calendar(p)}<p class="muted">${risk?'Feel like a quick lesson today? Pip has the trail map.':'A little Spanish each day lights up your calendar.'}</p>`,button('Back to the trail','close-modal'));}
 function claim(kind){
  const p=store.get(),day=localDay(),month=day.slice(0,7),key=kind==='day'?`quest:${day}`:kind==='month'?`month:${month}`:`friend:${weekStart()}`,add=kind==='day'?35:kind==='month'?60:30;
  if(p.claimed.includes(key))return;
  if(kind==='day'&&!questList.every(q=>dayStats(p)[q.id]>=q.goal))return;
  if(kind==='month'&&Object.entries(p.days).filter(([d])=>d.startsWith(month)).reduce((s,[,d])=>s+d.lessons,0)<20)return;
  if(kind==='friend'){const players=simulatedLeaderboard.getRows(p,weekStart()),friend=players.find(r=>r.id===p.friends[0]);if(!friend||friend.xp+players.find(r=>r.id==='you').xp<500)return;}
  store.update({claimed:[...p.claimed,key],gems:p.gems+add});render();openLoot(kind==='month'?'Trail of Stars badge unlocked!':'Bonus chest!',`+${add} gems`);badgeCheck();
 }
 function openLoot(title,loot){sound('chest');showDialog(title,`<div class="loot-reveal">${emblem('gift','gold',48)}<strong>${e(loot)}</strong><p class="muted">A little sparkle for the road ahead.</p></div>`,button('Collect','close-modal'));}
 function trailChest(unitId,index){const p=store.get(),unit=unitMap.get(unitId),key=`${unitId}:${index}`;if(!unit||![3,8].includes(+index))return;
  const threshold=+index===3?3:7;if(!lessons.filter(l=>l.unit===unit).slice(0,threshold).every(l=>isCleared(p,l)))return;
  if(p.chests.includes(key)){toast('You’ve already collected this chest.');return;}
  const gems=12+stableHash(key)%12,rare=Number(index)===8,hat=rare&&!p.inventory.includes('ranger');
  const now=Date.now();
  store.update({chests:[...p.chests,key],gems:p.gems+gems,boostUntil:rare?Math.max(now,p.boostUntil)+900000:p.boostUntil,inventory:hat?[...p.inventory,'ranger']:p.inventory});
  render();openLoot('Trail treasure!',`+${gems} gems${rare?' · 15 min Double XP':''}${hat?' · Ranger hat':''}`);badgeCheck();
 }
 function guide(id,i=0){
  const unit=unitMap.get(id);if(!unit)return;
  const tips=unit.skills.flatMap(skill=>skill.tips.map(t=>({skill,t}))),entry=tips[i];if(!entry)return;
  const {skill,t}=entry;
  showDialog('Guidebook',`<div class="tip-card" data-guide-id="${e(id)}" data-guide-index="${i}">${emblem('book','lavender',29)}<div class="eyebrow">${e(unit.title)} · ${i+1}/${tips.length}</div><h3>${e(skill.title)}</h3><p>${e(t.text)}</p><div class="tip-example"><span><strong lang="${e(course.locale)}">${e(t.target)}</strong>${t.romanization?`<small>${e(t.romanization)}</small>`:''}<small>${e(t.source)}</small></span>${speech(t.target)}</div></div>`,`${i>0?button('Previous',`guide:${id}:${i-1}`,{style:'secondary'}):''}${i<tips.length-1?button('Next tip',`guide:${id}:${i+1}`,{arrow:true}):button('Back to trail','close-modal')}`);
 }
 let guideTouch;
 dialog.addEventListener('touchstart',event=>{const card=event.target.closest('.tip-card'),touch=event.touches[0];guideTouch=card&&touch?{...card.dataset,x:touch.clientX,y:touch.clientY}:null;},{passive:true});
 dialog.addEventListener('touchend',event=>{const start=guideTouch,end=event.changedTouches[0];guideTouch=null;if(!start||!end)return;const dx=end.clientX-start.x,dy=end.clientY-start.y;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.6)guide(start.guideId,Number(start.guideIndex)+(dx<0?1:-1));},{passive:true});
 async function changeCourse(id){
  if(id===course.id)return;
  try{if(!await ensureCourse(id))throw new Error('Not available');}catch{toast('That course isn’t available right now.');return;}
  useCourse(id);switchProgress(id);music(false);badgeSnapshot=Object.fromEntries(getBadges(store.get()).map(b=>[b.title,b.tier]));dismiss(false);leave();window.scrollTo(0,0);toast(`${course.targetLanguage} trail is ready.`);
 }
 function handle(a,el){
  const [action,arg,sub]=a.split(':'),p=store.get();
  if(action==='close-modal'){dismiss();return;}
  if(action==='speak'){if(!speak(el.dataset.text,el.dataset.slow==='true',course.locale))toast('Audio isn’t available on this device.');return;}
  if(action==='more'){more=!more;render('more');if(more&&mobile.matches)shell.querySelector('.sidebar .course-switch')?.focus();return;}
  if(action==='course'){showDialog('Choose your course',`<div class="course-choices">${catalog.map(c=>`<div class="tip-example"><div><strong>${e(c.flag??'')} ${e(c.targetLanguage)}</strong><small>${e(c.sourceLanguage)} → ${e(c.targetLanguage)}</small></div>${c.id===course.id?icon('check',23):button('Choose',`course-select:${c.id}`,{style:'secondary'})}</div>`).join('')}</div>`,button(`Continue ${course.targetLanguage}`,'close-modal'));return;}
  if(action==='course-select'){void changeCourse(arg);return;}
  if(action==='hearts'){heartModal();return;}
  if(action==='streak'){streakModal();return;}
  if(action==='guide'){guide(arg,Number(sub)||0);return;}
  if(action==='lesson'||action==='shortcut'){
   const l=lessonMap.get(arg);if(!l||!unlocked(p,l))return;
   if(action==='lesson'&&!p.onboarded){lesson=null;onboard=0;dismiss(false);window.scrollTo(0,0);render('first');return;}
   if(action==='lesson'&&!p.settings.unlimited&&refreshHearts().hearts<=0){heartModal();return;}
   doLesson(action==='lesson'?'lesson':'shortcut',arg);return;
  }
  if(action==='locked'){const l=lessonMap.get(arg),active=nextLesson(p);modal(`${l?.title??'Lesson'} is locked`,`Finish ${active?.title??'the previous lesson'} to keep moving along the trail.`,active?button('Go to active lesson',`lesson:${active.id}`,{arrow:true}):undefined);return;}
  if(action==='chest'){trailChest(arg,sub);return;}
  if(action==='chest-locked'||action==='boss-locked'){modal(action==='chest-locked'?'Trail chest locked':'Boss battle locked',action==='chest-locked'?'Finish the lessons above this chest to unlock its treasure.':'Complete the unit lessons to challenge its guardian.');return;}
  if(action==='boss'){const l=unitMap.get(arg);if(!l)return;location.hash=`#/games/boss:${arg}`;return;}
  if(action==='onboard-close'){onboard=-1;render('first');return;}
  if(action==='onboard-next'){onboard=Math.min(3,onboard+1);render('first');return;}
  if(action==='onboard-mini'||action==='onboard-place'){doLesson(action==='onboard-mini'?'mini':'placement');return;}
  if(action==='onboard-reason'){store.settings({reason:reasonChoices[+arg]});onboard=2;render('first');return;}
  if(action==='onboard-goal'){store.settings({goal:+arg});onboard=3;render('first');return;}
  if(action==='practice'){doLesson(arg);return;}
  if(action==='vocab-more'){vocab.limit+=36;document.getElementById('vocab-results').innerHTML=vocabularyRows(store.get(),vocab.filter,vocab.query,vocab.limit);document.querySelector('[data-action=vocab-more]')?.focus({preventScroll:true});return;}
  if(action.startsWith('lesson-')||['option','pair','tile'].includes(action)){lessonAction(lesson,a,ctx);if(lesson?.done)badgeCheck();return;}
  if(action.startsWith('game-')){gameAction(game,a,ctx);if(game?.result||game?.puzzle?.done)badgeCheck();return;}
  if(action==='claim'){claim(arg);return;}
  if(action==='buy'){const text=buy(arg);toast(text);render(a);badgeCheck();return;}
  if(action==='outfit'){if(arg==='trail'||p.inventory.includes(arg)){store.settings({outfit:arg});render(a);}return;}
  if(action==='follow'){if(!botFriends.some(f=>f.id===arg))return;store.update({friends:p.friends.includes(arg)?p.friends.filter(f=>f!==arg):[...p.friends,arg]});render(a);badgeCheck();return;}
  if(action==='react'){const name=botFriends.find(f=>f.id===sub)?.name;if(!name||!p.friends.includes(sub))return;const key=`friend:${arg}:${sub}:${localDay()}`;if(p.reactions.includes(key)){toast('You already sent one today.');return;}store.update({reactions:[...p.reactions,key]});toast(`${arg==='nudge'?'Nudge':'High-five'} sent to ${name} in this simulation!`);badgeCheck();return;}
  if(action==='export'){const url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download=`wordwild-${localDay()}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Progress exported.');return;}
  if(action==='import'){document.getElementById('import-file')?.click();return;}
  if(action==='import-confirm'){try{if(imported.settings?.language&&imported.settings.language!==course.id)throw new Error('Course mismatch');store.replace(imported);imported=null;badgeSnapshot=Object.fromEntries(getBadges(store.get()).map(b=>[b.title,b.tier]));dismiss(false);render('first');toast('Progress imported.');}catch{toast('That isn’t a valid Wordwild progress file.');}return;}
  if(action==='reset'){modal('Reset all progress?','This removes your lessons, purchases, and settings from this device. Export a backup first if you want to keep them.',`${button('Cancel','close-modal',{style:'secondary'})}${button('Reset progress','reset-confirm',{style:'danger'})}`);return;}
  if(action==='reset-confirm'){store.reset();store.settings({language:course.id});music(false);badgeSnapshot={};dismiss(false);leave();toast('A fresh trail is ready.');return;}
  if(action==='reminder-snooze'){store.settings({snoozedUntil:+new Date().setHours(24,0,0,0)});dismiss();toast('Reminder snoozed until tomorrow.');}
 }
 root.addEventListener('click',event=>{
  if(event.target===dialog){dismiss();return;}
  const el=event.target.closest('[data-action]');if(el&&!el.disabled){event.preventDefault();handle(el.dataset.action,el);return;}
  const link=event.target.closest('a[href]');if(link){if(link.classList.contains('skip')){event.preventDefault();shell.querySelector('#main-content')?.focus();return;}if(dialog.open)dismiss(false);if(lesson||game&&link.hash===location.hash){event.preventDefault();leave(link.hash.replace('#/',''));return;}if(more){more=false;if(link.hash===location.hash)render('more');}}
 });
 root.addEventListener('input',event=>{const t=event.target,name=t.dataset.input;if(name==='lesson'&&lesson){lesson.draft=t.value;const check=chooseAction('lesson-check')??shell.querySelector('[data-action=lesson-check]');if(check)check.disabled=!t.value.trim();}if(name==='game'&&game)game.draft=t.value;if(name==='vocab'){vocab.query=t.value;vocab.limit=36;document.getElementById('vocab-results').innerHTML=vocabularyRows(store.get(),vocab.filter,vocab.query,vocab.limit);}});
 root.addEventListener('change',async event=>{
  const t=event.target,setting=t.dataset.setting;if(setting==='language'){await changeCourse(t.value);return;}if(setting){const value=t.type==='checkbox'?t.checked:['goal','volume'].includes(setting)?Number(t.value):t.value;store.settings({[setting]:setting==='name'?String(value).trim()||'Explorer':value});if(setting==='music')music(t.checked);if(setting==='theme'||setting==='tint')applyTheme();if(setting==='name'||setting==='frame'||setting==='unlimited'||setting==='streakVisible'){const before=t.id||setting;render();shell.querySelector(`[data-setting="${before}"]`)?.focus({preventScroll:true});}}
  if(t.dataset.input==='vocab-filter'){vocab.filter=t.value;vocab.limit=36;document.getElementById('vocab-results').innerHTML=vocabularyRows(store.get(),vocab.filter,vocab.query,vocab.limit);}
  if(t.id==='import-file'&&t.files[0]){try{const file=t.files[0];if(file.size>5e6)throw new Error('Too large');imported=JSON.parse(await file.text());if(imported?.version!==1)throw new Error('Invalid version');modal('Import progress?','This will replace your current progress and settings.',`${button('Import backup','import-confirm')}${button('Cancel','close-modal',{style:'secondary'})}`);}catch{toast('Couldn’t read that Wordwild backup.');}t.value='';}
 });
 root.addEventListener('submit',event=>{if(event.target.matches('[data-game-form]')){event.preventDefault();handle('game-submit',event.target);}});
 dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
 const keyHandler=event=>{
  if(dialog.open)return;if(event.key==='Escape'&&more){more=false;render('more');return;}
  const input=event.target.matches?.('input,textarea,select,[contenteditable]');
  if(lesson&&!lesson.done&&!lesson.paused){if(event.key==='Enter'&&input){event.preventDefault();handle('lesson-check',event.target);return;}
   if(event.key==='Enter'&&lesson.selected!==null&&event.target.dataset?.action===`option:${lesson.selected}`&&!lesson.feedback){event.preventDefault();handle('lesson-check',event.target);return;}
   if(!input&&/^[1-4]$/.test(event.key)&&!lesson.feedback&&lesson.options?.[+event.key-1]){event.preventDefault();handle(`option:${+event.key-1}`,event.target);}
  }else if(game?.started&&!game.result&&!input&&/^[1-4]$/.test(event.key)&&['blitz','boss'].includes(game.mode)){event.preventDefault();handle(`game-answer:${+event.key-1}`,event.target);}
 };
 document.addEventListener('keydown',keyHandler);
 const refresh=()=>{const p=store.get(),hearts=p.hearts,day=localDay(),now=new Date(),updated=refreshHearts();
  const countdown=dialog.open?dialog.querySelector('[data-heart-countdown]'):null;
  if(countdown){if(hearts!==updated.hearts)heartModal();else countdown.textContent=heartTimeText(updated);}
  if(!lesson&&!game&&onboard<0&&(daySeen!==day||hearts!==updated.hearts)){daySeen=day;if(page==='leaderboard'||page==='friends')refreshLeague();render();}
  const s=p.settings;if(s.reminders&&!lesson&&!game&&onboard<0&&!dialog.open&&reminderShown!==day&&s.snoozedUntil<+now&&s.reminderTime<=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`&&p.lastDay!==day&&!document.hidden){reminderShown=day;showDialog('A little trail time?',`<p class="muted">${e(['Have a minute? Pip found a new word for you.','A tiny Spanish break could be nice.','Pip has the map if you feel like exploring.'][stableHash(day)%3])}</p>`,`${button('Sounds good','close-modal')}${button('Snooze until tomorrow','reminder-snooze',{style:'secondary'})}`);}};
 const refreshTimer=setInterval(refresh,30000);
 const onHashChange=()=>routeChange();window.addEventListener('hashchange',onHashChange);
 window.addEventListener('focus',refresh);
 deviceTheme.addEventListener('change',applyTheme);
 document.addEventListener('visibilitychange',refresh);
 root.addEventListener('pointerdown',()=>{if(store.get().settings.music)music(true);},{once:true});
 routeChange(true);refresh();
 return {destroy(){clearInterval(refreshTimer);stopGame(game);stopLesson();window.removeEventListener('hashchange',onHashChange);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);document.removeEventListener('keydown',keyHandler);deviceTheme.removeEventListener('change',applyTheme);root.replaceChildren();}};
}
