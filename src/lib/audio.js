import {store} from '../store/progress.js';
let ctx, ambient;
const themes={correct:[523,659], wrong:[294,196], win:[523,659,784,1047], chest:[440,587,784,1047], streak:[392,523,784], level:[392,523,659,784,1047]};
export function sound(kind,combo=0){const settings=store.get().settings;if(!settings.sound)return;
 try{const AC=window.AudioContext??window.webkitAudioContext;if(!AC)return;ctx??=new AC();if(ctx.state==='suspended')void ctx.resume().catch(()=>{});
 const time=ctx.currentTime;for(const [i,hz] of (themes[kind]??themes.correct).entries()) {const o=ctx.createOscillator(),g=ctx.createGain(),at=time+i*.085;o.type=settings.soundPack==='arcade'?'triangle':'sine';o.frequency.value=hz*(kind==='correct'?1+Math.min(combo,14)*.027:1);g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(Math.max(.001,Math.min(1,settings.volume/100)*.12),at+.018);g.gain.exponentialRampToValueAtTime(.001,at+.22);o.connect(g).connect(ctx.destination);o.start(at);o.stop(at+.25);}}catch{/* Playback is optional. */}
}
export function music(active){
 if(!active){if(ambient)clearInterval(ambient);ambient=null;return;}if(ambient)return;
 const play=()=>{try{const AC=window.AudioContext??window.webkitAudioContext;if(!AC)return;ctx??=new AC();if(ctx.state==='suspended')void ctx.resume().catch(()=>{});const s=store.get().settings;[130.81,164.81,196,261.63,220].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime+i*1.1;o.frequency.value=f;g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(Math.max(.001,s.volume/100*.045),at+.3);g.gain.exponentialRampToValueAtTime(.001,at+1.6);o.connect(g).connect(ctx.destination);o.start(at);o.stop(at+1.65);});}catch{}};
 play();ambient=setInterval(play,6500);
}
export const canSpeak=()=> 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
export function speak(text,slow=false,locale='es-ES'){if(!canSpeak())return false;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=locale;u.rate=slow?.60:.92;u.volume=Math.max(0,Math.min(1,store.get().settings.volume/100));speechSynthesis.speak(u);return true;}catch{return false;}}
export function recognize({onResult,onEnd,onError,locale='es-ES'}){
 const API=window.SpeechRecognition??window.webkitSpeechRecognition;if(!API){onError('Speech recognition isn’t available in this browser.');return null;}
 const r=new API();r.lang=locale;r.maxAlternatives=3;r.onresult=e=>onResult(Array.from(e.results[0],o=>({text:o.transcript,confidence:o.confidence})));r.onend=onEnd;r.onerror=()=>onError('Couldn’t use the microphone. You can try again or skip.');
 try{r.start();return r;}catch{onError('Couldn’t start the microphone.');return null;}
}
