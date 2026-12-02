import {course, lessons, nextLesson, isCleared, unlocked, skillProgress} from '../data/course.js';
import {effectiveStreak} from '../store/progress.js';
import {bar, emblem, icon, e, mascot, title, stats, week, questRows} from '../components/ui.js';

const xy=[[43,100],[32,224],[40,346],[53,468],[43,590],[33,712],[44,834],[55,956],[45,1078],[34,1200],[43,1322],[54,1444],[44,1566]];
const labels=['solidStar','book','flag','leaf','bolt'];
function pathNodes(p,unit){
 const unitLessons=lessons.filter(l=>l.unit===unit), complete=unitLessons.every(l=>isCleared(p,l));
 const active=nextLesson(p), rows=unitLessons.map(l=>({type:'lesson',l}));
 if(rows.length>=3)rows.splice(3,0,{type:'chest'});if(rows.length>8)rows.splice(8,0,{type:'chest'});rows.push({type:'boss'});
 const points=rows.map((_,i)=>xy[i]??[xy[4+(i-4)%8][0],100+i*122]);
 const position=i=>`--x:${points[i][0]}%;--y:${points[i][1]}px`;
 return `<div class="trail" style="--trail-height:${points[rows.length-1][1]+66}px"><svg class="trail-line" viewBox="0 0 100 ${points[rows.length-1][1]+66}" preserveAspectRatio="none" aria-hidden="true"><path d="M ${points[0].join(' ')} ${rows.slice(1).map((_,i)=>`C ${points[i][0]} ${points[i][1]+66}, ${points[i+1][0]} ${points[i+1][1]-66}, ${points[i+1].join(' ')}`).join(' ')}" vector-effect="non-scaling-stroke"/></svg>
 ${rows.map(({type,l},i)=>{
  if(type==='lesson'){
   const done=isCleared(p,l),isActive=l===active,locked=!unlocked(p,l),crown=skillProgress(p,l.skill),state=done?'completed':isActive?'current':locked?'locked':'open';
   return `<div class="trail-stop ${state}" style="${position(i)}">${isActive?`<button class="start-callout" data-action="lesson:${l.id}">START ${icon('arrow',15)}</button>`:''}<button type="button" class="node ${state}" title="${e(l.title)}${locked?' · locked':''}" aria-label="${e(l.title)}, ${locked?'locked':done?'complete':'start lesson'}, skill level ${crown} of 5" data-action="${locked?'locked':'lesson'}:${l.id}">${icon(done?'check':isActive?'solidStar':labels[l.level],30)}${locked?`<span class="node-lock">${icon('lock',11)}</span>`:''}${done&&crown>0?`<span class="node-crown">${icon('crown',11)} ${crown}</span>`:''}</button>${isActive?`<span class="node-label">${e(l.title)}</span>`:''}</div>`;
  }
  if(type==='chest'){
   const id=`${unit.id}:${i}`,open=rows.slice(0,i).every(r=>r.type!=='lesson'||isCleared(p,r.l)),claimed=p.chests.includes(id);
   return `<div class="trail-stop" style="${position(i)}"><button class="node chest ${open?'open':'locked'} ${claimed?'claimed':''}" title="Trail chest" aria-label="${claimed?'Opened':open?'Open':'Locked'} trail chest" data-action="${open?'chest':'chest-locked'}:${id}">${icon(claimed?'check':'gift',29)}</button><span class="node-label chest-label">TRAIL CHEST</span></div>`;
  }
  return `<div class="trail-stop" style="${position(i)}"><button class="node boss ${complete?'open':'locked'}" data-action="${complete?'boss':'boss-locked'}:${unit.id}" aria-label="${complete?'Fight':'Locked'}: ${e(unit.boss)}">${icon(p.bosses[unit.id]?'check':'shield',29)}</button><span class="node-label chest-label">UNIT BOSS</span></div>`;
 }).join('')}
 ${unit===course.units[0]?`<div class="trail-buddy"><div class="pip-bubble"><span>${course.id==='en-es'?'¡Hola, explorer!':'Hello, explorer!'}</span><small>Let’s go a little wild.</small></div>${mascot('idle')}</div><span class="trail-ornament a">${icon('spark',14)}</span><span class="trail-ornament b">${icon('spark',10)}</span><span class="trail-ornament c">${icon('spark',15)}</span>`:''}</div>`;
}
const streakCard=p=>`<section class="card streak-card" aria-labelledby="streak-title"><div class="card-head"><h2 id="streak-title">Your streak</h2><button type="button" class="icon-btn subtle" data-action="streak" aria-label="View streak calendar">${icon('chevron',18)}</button></div><div class="streak-main"><div class="flame-tile">${icon('fire',34)}</div><div><strong>${effectiveStreak(p)} day streak</strong><p>${effectiveStreak(p)?'Look at you go!':'Start a lesson to light it up!'}</p></div></div>${week(p)}</section>`;
export function learnPage(p){
 const active=nextLesson(p),unitIndex=Math.max(0,course.units.indexOf(active?.unit));
 return `<div class="learn-head">${title(`THE ${course.targetLanguage.toUpperCase()} TRAIL`,'Learning path','Little lessons. Big adventures.')}${stats(p)}</div><div class="learn-grid"><div class="trail-main">${course.units.map((unit,idx)=>`<section class="path-unit" id="trail-${unit.id}" aria-label="Unit ${idx+1}: ${e(unit.title)}"><header class="unit-hero theme-${idx+1}"><div class="hero-copy"><div class="unit-kicker">SECTION 1 <span></span> UNIT ${idx+1}</div><h2>${e(unit.title)}</h2><p>${e(unit.description)}</p></div><div class="hero-illustration" aria-hidden="true">${icon(unit.icon,70)}<span>${icon('spark',13)}</span><span>${icon('spark',9)}</span></div><button class="guide-button" aria-label="Guidebook" type="button" data-action="guide:${unit.id}">${icon('book',18)}<span>Guidebook</span></button></header>${idx===0?`<div class="trail-meta"><span>${icon('flag',15)} YOUR TRAIL</span><span>${unit.skills.flatMap(s=>s.lessons).filter(l=>p.lessons[l.id]).length} / ${unit.skills.flatMap(s=>s.lessons).length} lessons</span></div>`:''}${pathNodes(p,unit)}</section>`).join('')}</div><aside class="dashboard" aria-label="Activity overview">${p.settings.streakVisible?streakCard(p):''}<section class="card quests-card"><div class="card-head"><h2>Daily quests</h2><a class="small-link" href="#/quests">View all ${icon('chevron',14)}</a></div><div class="quest-rows">${questRows(p)}</div></section><section class="practice-callout"><span class="callout-spark">${icon('spark',28)}</span>${emblem('cards','lavender',22)}<h2>Make it stick</h2><p>Revisit what you’ve learned and keep those words fresh.</p><a class="small-link" href="#/practice">Go to practice ${icon('arrow',16)}</a></section>${unitIndex>0?`<a class="btn secondary" href="#/learn?unit=${unitIndex+1}">Jump to current unit ${icon('down',17)}</a>`:''}<footer class="dashboard-footer"><span>MADE FOR CURIOUS MINDS</span> ${icon('spark',10)}</footer></aside></div>`;
}
