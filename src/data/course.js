import spanish from './spanish.json' with {type:'json'};
import metadata from './catalog.json' with {type:'json'};
export const catalog=metadata.courses;
export const defaultCourseId=metadata.defaultCourse;
export let course=spanish,words,wordMap,exercisesById,lessons,lessonMap,unitMap;
const cached=new Map([[spanish.id,spanish]]);
function indexCourse(data){
 course=data;words=data.words;wordMap=new Map(words.map(w=>[w.id,w]));exercisesById=new Map();
 lessons=course.units.flatMap(unit=>unit.skills.flatMap(skill=>skill.lessons.map((lesson,level)=>{for(const x of lesson.exercises)exercisesById.set(x.id,x);return {...lesson,unit,skill,level};})));
 lessonMap=new Map(lessons.map(l=>[l.id,l]));unitMap=new Map(course.units.map(u=>[u.id,u]));
}
indexCourse(spanish);
export async function ensureCourse(id){
 if(cached.has(id))return cached.get(id);
 const entry=catalog.find(c=>c.id===id);if(!entry||!/^[-\w]+\.json$/.test(entry.file??''))return null;
 const res=await fetch(`/assets/courses/${entry.file}`);if(!res.ok)return null;
 const data=await res.json();if(data.id!==id||!Array.isArray(data.units)||!Array.isArray(data.words)||!data.words.length||!data.units.length)return null;
 cached.set(id,data);return data;
}
export function useCourse(id){const data=cached.get(id);if(!data)return false;if(data!==course)indexCourse(data);return true;}
export const skillProgress=(p,skill)=>skill.lessons.filter(l=>p.lessons[l.id]).length;
export const isCleared=(p,l)=>Boolean(p.lessons[l.id])||course.units.indexOf(l.unit)<p.placed;
export const nextLesson=p=>lessons.find(l=>!isCleared(p,l));
export const unlocked=(p,l)=>{const i=lessons.indexOf(l);return isCleared(p,l)||i<1||isCleared(p,lessons[i-1]);};
export const reviewWords=p=>{const now=Date.now(),due=words.filter(w=>p.cards[w.id]?.due<=now).sort((a,b)=>p.cards[a.id].repetitions-p.cards[b.id].repetitions);return [...due,...words.filter(w=>p.cards[w.id]&&p.cards[w.id].due>now).sort((a,b)=>p.cards[a.id].repetitions-p.cards[b.id].repetitions),...words.filter(w=>!p.cards[w.id])];};
