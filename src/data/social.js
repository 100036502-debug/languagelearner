import {dayKey,dayNumber,localDay,stableHash} from '../lib/logic.js';
import {store} from '../store/progress.js';
export const tiers=['Bronze','Silver','Gold','Sapphire','Diamond'];
const names=['Sofia R.','Jules','Maya P.','Emilio','River','Pia L.','Luna','Omar N.','Nico','Ana V.','Camila','Milo','José M.','Natalie','Val','Kit','Leo K.','Noa','Inez','Chase','Nora','Tavi','Juan C.','Lia','Cora','Ren','Edie','Paz','Ollie'];
const emojis=['🌙','🌻','🐈','☄️','🦎','🍵','🐋','🍇','🪁','🍊','🦋','🚲','🎸','🪴','🍓','🌿','⭐','🏕️','🐬','🌈','🦕','🪻','🎨','🐝','🐚','🎧','⭐','🌵','🌾'];
export const botFriends=names.slice(0,6).map((name,i)=>({id:`bot-${i}`,name,avatar:emojis[i],streak:[14,7,12,20,3,9][i]}));
export function weekStart(day=localDay()){const n=dayNumber(day),offset=(new Date(`${day}T00:00:00Z`).getUTCDay()+6)%7;return dayKey(n-offset);}
export function weeklyXP(p,week){return Object.entries(p.days).reduce((sum,[d,s])=>dayNumber(d)>=dayNumber(week)&&dayNumber(d)<dayNumber(week)+7?sum+s.xp:sum,0);}
export const simulatedLeaderboard={getRows(p,week,now=localDay(),tier=p.league.tier){const elapsed=Math.max(0,Math.min(7,dayNumber(now)-dayNumber(week)+1));return [...names.map((name,i)=>{const base=stableHash(`${week}:${i}`),xp=(Array.from({length:elapsed},(_,d)=>((base>>>((d*4)%24))%29)+4+tier*4).reduce((a,b)=>a+b,0))*2;return {name,avatar:emojis[i],xp,id:`bot-${i}`};}),{name:p.settings.name,avatar:'',xp:weeklyXP(p,week),id:'you'}].sort((a,b)=>b.xp-a.xp||a.id.localeCompare(b.id));}};
export function refreshLeague(provider=simulatedLeaderboard){
 const p=store.get(),week=weekStart(),state=p.league;if(!state.week)return store.update({league:{week,tier:0}});if(week<=state.week)return p;
 const rank=provider.getRows(p,state.week,dayKey(dayNumber(state.week)+6)).findIndex(r=>r.id==='you')+1;
 return store.update({league:{week,tier:Math.min(4,Math.max(0,state.tier+(rank<=10?1:rank>25?-1:0)))}});
}
