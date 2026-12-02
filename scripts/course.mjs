import {readFile,writeFile} from 'node:fs/promises';
const raw=await readFile(new URL('vocab.txt',import.meta.url),'utf8');
const dialogueText=await readFile(new URL('dialogues.txt',import.meta.url),'utf8');
const dialogues=new Map(dialogueText.trim().split('\n').filter(line=>line&&!line.startsWith('#')).map(line=>{
 const [id,...rest]=line.split(' | ');const variants=rest.pop().split(';'),prompt=rest.pop();const lines=rest.map(turn=>{const at=turn.indexOf(':');return {speaker:turn.slice(0,at),text:turn.slice(at+2)};});
 return [id,{lines,prompt,answers:[variants[0]],options:variants,explanation:`The dialogue points to “${variants[0]}.”`}];
}));
const units=[['First steps','Say hello and introduce yourself.','The Echo Sprite','mountain',2],['Order food','Take a seat and order a bite.','The Snack Goblin','leaf',1],['Around town','Find your way and explore the market.','The Map Minotaur','map',2],['Daily rhythm','Tell the time and talk about your routine.','The Clock Golem','clock',1],['Into the wild','Explore nature and share your favorite things.','The Trail Dragon','fire',2]];
const idify=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const images={hola:'👋',adiós:'👋',gracias:'💛','buenos días':'🌅','buenas noches':'🌙',agua:'💧',café:'☕',té:'🫖',leche:'🥛',manzana:'🍎',pera:'🍐',fresa:'🍓',naranja:'🍊',limón:'🍋',pan:'🥖',arroz:'🍚',pollo:'🍗',pescado:'🐟',queso:'🧀',huevo:'🥚',perro:'🐶',gato:'🐱',oso:'🐻',zorro:'🦊',sol:'☀️',luna:'🌙',nube:'☁️',lluvia:'🌧️',flor:'🌷',mar:'🌊',avión:'✈️',tren:'🚆',taza:'☕',hotel:'🏨',casa:'🏡',guitarra:'🎸',jueves:'📅',reloj:'⏰',dibujo:'🎨',cantante:'🎤',abuela:'👵',médica:'🩺',camisa:'👔',zapatos:'👞',pelota:'⚽',regalo:'🎁'};
const course={id:'en-es',sourceLanguage:'English',targetLanguage:'Spanish',locale:'es-ES',direction:'ltr',words:[],units:[]};
const lines=raw.trim().split('\n').filter(Boolean);const skills=[];let skill;
for(const line of lines){
 if(line.startsWith('# ')){const [local,title,description,tip,example]=line.slice(2).split(' | ');const [target,source]=example.split('=');skill={id:idify(title),title,local,description,tips:[{text:tip,target,source}],lessons:[]};skills.push(skill);continue;}
 const [title,rawWords]=line.split(' | '), id=idify(title);const words=rawWords.split(';').map(pair=>{const [target,rawSource]=pair.split('=');const [source,...alternates]=rawSource.trim().split('/');return {id:`${id}-${idify(target)}`,target,source,alternates,image:images[target]??null,audio:null,tags:[skill.id],partOfSpeech:target.includes(' ')?'phrase':source.startsWith('to ')?'verb':['Meet the family','Meet a friend','Talk about work','Order a drink','Choose a snack','Have a meal','Set the table','Find a place','Get around','Plan a trip','Find an outfit','Go into nature','Spot an animal','Explore smaller wildlife','Play a sport','Enjoy the arts'].includes(title)?'noun':['Describe people','Pick a color'].includes(title)?'adjective':['Count to fifteen','Count higher'].includes(title)?'numeral':'unspecified'};});course.words.push(...words);
 const get=(i)=>words[i%words.length];
 const exercise=(i,type,fields={})=>({id:`${id}-${i+1}`,type,wordIds:[get(i).id],prompt:'',answers:[get(i).source,...get(i).alternates],explanation:`“${get(i).target}” means “${get(i).source}.”`,...fields});
 const choices=(i,direction)=>[...new Set(Array.from({length:words.length},(_,n)=>get(i+n)[direction]))].slice(0,4);
 const pairs=[];for(const w of [...words.slice(6,9),...words])if(pairs.length<3&&!pairs.some(p=>p.target===w.target||p.source===w.source))pairs.push(w);
 const bank=(value)=>[...value.split(' '),...['no','gracias','hoy','tú','allí'].filter(x=>!value.toLowerCase().split(' ').includes(x)).slice(0,2)];
 const titleFor=i=>`What does “${get(i).target}” mean?`;
 const dialogue=dialogues.get(id);if(!dialogue)throw new Error(`Missing dialogue for ${id}`);
 const exercises=[
 exercise(0,'choice',{prompt:titleFor(0),options:choices(0,'source'),image:get(0).image}),
 exercise(1,'picture',{prompt:`Choose the Spanish for “${get(1).source}.”`,image:get(1).image,options:choices(1,'target'),answers:[get(1).target]}),
 exercise(2,'typing',{prompt:`Translate into English: “${get(2).target}”`}),
 exercise(3,'bank',{prompt:`Build the Spanish for “${get(3).source}.”`,tiles:bank(get(3).target),answers:[get(3).target]}),
 exercise(4,'listening',{prompt:'What do you hear?',audioText:get(4).target,answers:[get(4).target],options:choices(4,'target')}),
 exercise(5,'speaking',{prompt:'Say this aloud',audioText:get(5).target,answers:[get(5).target]}),
 exercise(6,'match',{prompt:'Match the Spanish and English',wordIds:pairs.map(w=>w.id),pairs:pairs.map(w=>({a:w.target,b:w.source})),answers:['matched']}),
 exercise(7,'blank',{prompt:`Choose the missing Spanish word: ${get(7).target.includes(' ')?get(7).target.split(' ').slice(0,-1).join(' ')+' ___':'___'} (“${get(7).source}”)`,answers:[get(7).target.split(' ').at(-1)],options:[...new Set(choices(7,'target').map(s=>s.split(' ').at(-1)))]}),
 exercise(8,'hearbank',{prompt:'Tap the words you hear',audioText:get(8).target,tiles:bank(get(8).target),answers:[get(8).target]}),
 exercise(9,'story',dialogue),
 exercise(10,'choice',{prompt:titleFor(10),options:choices(10,'source')}),
 exercise(11,'typing',{prompt:`Translate into Spanish: “${get(11).source}”`,answers:[get(11).target]}),
 exercise(12,'choice',{prompt:titleFor(12),options:choices(12,'source')}),
 exercise(13,'choice',{prompt:titleFor(13),options:choices(13,'source')}),
 exercise(14,'choice',{prompt:titleFor(14),options:choices(14,'source')})];
 if(id==='say-hello'){
  exercises[0].options=['Hello','Goodbye','Please','Thank you'];exercises[0].explanation='“Hola” is a friendly hello, any time of day.';
  exercises[1].image='👋';exercises[6].explanation='These are time-of-day greetings: morning, afternoon, and evening.';exercises[9].explanation='“Hasta luego” is a casual way to say “see you later.”';
 }
 skill.lessons.push({id,title,wordIds:words.map(w=>w.id),exercises});
}
for(const [i,[title,description,boss,icon,count]] of units.entries()) course.units.push({id:`unit-${i+1}`,title,description,boss,icon,skills:skills.splice(0,count)});
await writeFile(new URL('../src/data/spanish.json',import.meta.url),JSON.stringify(course,null,2)+'\n');
