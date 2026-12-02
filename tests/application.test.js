import test from 'node:test';
import assert from 'node:assert/strict';
import {mountApp} from '../src/application.js';
import {store} from '../src/store/progress.js';

// DOM boundary smoke test: use the actual router and delegation, without
// treating the lightweight nodes here as a visual/browser accessibility test.
class Element {
 constructor(tag='div'){this.tagName=tag;this.dataset={};this.handlers=new Map();this.children=[];this.open=false;this.isConnected=true;}
 addEventListener(name,fn){this.handlers.set(name,fn);}
 removeEventListener(name){this.handlers.delete(name);}
 setAttribute(name,value){this[name]=value;}
 replaceChildren(...nodes){this.children=nodes;}
 querySelector(){return null;}
 querySelectorAll(){return [];}
 showModal(){this.open=true;}
 close(){this.open=false;}
}

test('app boots the learn shell and routes through onboarding, guidebook and pages',()=>{
 store.reset();
 const windowNode=new Element(),doc=new Element(),theme=new Element(),root=new Element();
 const media=new Element();media.matches=false;
 globalThis.location={hash:''};globalThis.matchMedia=()=>media;
 globalThis.window=windowNode;windowNode.scrollTo=()=>{};
 globalThis.document=doc;doc.createElement=tag=>new Element(tag);doc.documentElement=new Element('html');doc.querySelector=()=>theme;
 const app=mountApp(root),[shell,dialog]=root.children;
 const click=action=>root.handlers.get('click')({preventDefault(){},target:{closest:s=>s==='[data-action]'?{dataset:{action}}:null}});
 const route=(hash)=>{location.hash=hash;windowNode.handlers.get('hashchange')();};
 try{
  assert.match(shell.innerHTML,/Learning path/);assert.match(shell.innerHTML,/Your streak/);assert.match(shell.innerHTML,/Daily quests/);
  click('guide:unit-1');assert.equal(dialog.open,true);assert.match(dialog.innerHTML,/Guidebook/);
  click('close-modal');assert.equal(dialog.open,false);
  click('lesson:say-hello');assert.match(shell.innerHTML,/Jump to the warm-up/);
  click('onboard-next');click('onboard-reason:1');click('onboard-goal:10');
  assert.equal(store.get().settings.goal,10);click('onboard-mini');assert.match(shell.innerHTML,/Trail warm-up/);
  route('#/practice');assert.match(shell.innerHTML,/Mistakes review/);
  route('#/games/memory');assert.match(shell.innerHTML,/Easy · 4 pairs/);
  route('#/settings');assert.match(shell.innerHTML,/Unlimited hearts/);
 }finally{app.destroy();store.reset();}
});
