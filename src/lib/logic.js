export const HOUR=3600000, HEART_TIME=4*HOUR, MAX_HEARTS=5;
export const localDay=(date=new Date())=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
export const dayNumber=key=>Date.parse(key+'T00:00:00Z')/86400000;
export const dayKey=n=>new Date(n*86400000).toISOString().slice(0,10);
// Fold Latin accents without treating voiced and unvoiced kana (or other scripts) as the same letter.
export const normalize=s=>String(s).normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu,'$1').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu,'').replace(/\s+/g,' ').trim();
export function editDistance(a,b){
 let row=Array.from({length:b.length+1},(_,j)=>j), before=row;
 for(let i=1;i<=a.length;i++){
  const next=[i]; for(let j=1;j<=b.length;j++){
   next[j]=Math.min(row[j]+1,next[j-1]+1,row[j-1]+(a[i-1]!==b[j-1]));
   if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) next[j]=Math.min(next[j],before[j-2]+1);
  } before=row; row=next;
 } return row[b.length];
}
export function checkAnswer(input,answers,fuzzy=true){
 const a=normalize(input); if(!a)return 'wrong';
 if(answers.some(b=>normalize(b)===a))return 'correct';
 return fuzzy&&answers.some(b=>{b=normalize(b);return a.length>=5&&b.length>=5&&editDistance(a,b)<=1;})?'typo':'wrong';
}
export const levelFromXP=xp=>1+Math.floor(Math.sqrt(Math.max(0,xp)/75));
export const comboMultiplier=combo=>Math.min(3,1+Math.floor(combo/5));
export function lessonXP(accuracy,time,combo){
 const comboBonus=Math.min(15,Math.floor(combo/3)*comboMultiplier(combo));
 return 10+Math.round(accuracy*5)+(time<90000?3:0)+comboBonus;
}
export function regenerate({hearts,heartAnchor},now){const gain=Math.max(0,Math.floor((now-heartAnchor)/HEART_TIME));if(!gain||hearts>=5)return {hearts,heartAnchor};return {hearts:Math.min(5,hearts+gain),heartAnchor:heartAnchor+gain*HEART_TIME};}
export function loseHeart(p,now){const h=regenerate(p,now);return {hearts:Math.max(0,h.hearts-1),heartAnchor:h.hearts===5?now:h.heartAnchor};}
export function advanceStreak(p,today){
 const gap=dayNumber(today)-dayNumber(p.lastDay);if(p.lastDay&&gap<=0)return {};
 if(!p.lastDay)return {streak:1,lastDay:today};
 const missed=gap-1;const canBridge=missed<=p.freezes || (p.amulet&&missed<=2&&Array.from({length:missed},(_,i)=>new Date(dayKey(dayNumber(p.lastDay)+i+1)).getUTCDay()).every(d=>d===0||d===6));
 return {lastDay:today,streak:canBridge?p.streak+1:1,freezes:missed<=p.freezes?p.freezes-missed:p.freezes,amulet:canBridge&&missed>p.freezes?false:p.amulet};
}
export function schedule(card,quality,now=Date.now()){
 const old=card??{ease:2.5,interval:0,repetitions:0};const repetitions=quality<3?0:old.repetitions+1;
 const interval=quality<3?0:repetitions===1?1:repetitions===2?3:Math.round(old.interval*old.ease);
 const ease=Math.max(1.3,old.ease+(0.1-(5-quality)*(0.08+(5-quality)*0.02)));
 return {ease,interval,repetitions,due:now+(interval?interval*24*HOUR:10*60000)};
}
export function shuffle(list,random=Math.random){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[j],a[i]]=[a[i],a[j]];}return a;}
export const stableHash=s=>Array.from(s).reduce((h,c)=>(Math.imul(h,31)+c.charCodeAt(0))>>>0,0);
export function puzzleColors(value,secret){const result=Array(value.length).fill('miss');const remainder=secret.split('');[...value].forEach((v,i)=>{if(v===secret[i]){result[i]='hit';remainder[i]=null;}});[...value].forEach((v,i)=>{if(result[i]==='hit')return;const j=remainder.indexOf(v);if(j>=0){result[i]='near';remainder[j]=null;}});return result;}
export const escapeHTML=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
