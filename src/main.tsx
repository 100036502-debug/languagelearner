import {useEffect, useRef, useState} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {MotionConfig, motion} from 'framer-motion';
import {createStore} from 'zustand/vanilla';
import {mountApp,loadActiveCourse} from './application.js';
import {store} from './store/progress.js';
import {registerShell} from './lib/pwa.js';
import type {UserProgress} from './models';
import './framework.css';

const progress = createStore<UserProgress>(() => store.get() as UserProgress);
store.useStateDriver({getState:progress.getState,setState:(next:unknown)=>progress.setState(next as UserProgress,true)});

/** Both entrypoints share the same view factories and event controller. */
function Wordwild() {
  const mount = useRef<HTMLDivElement>(null);
  const [online,setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const host = mount.current!;
    let view: Root | undefined;
    // Flush after the controller commits a view so it can restore focus synchronously.
    // Start outside the React effect commit to avoid nested flushSync on first paint.
    let app: ReturnType<typeof mountApp> | undefined;
    const tick = setTimeout(() => {
      app = mountApp(host,{renderSurface:(target:HTMLElement,markup:string,scene:string)=>{
        view ??= createRoot(target);
        flushSync(() => view!.render(
          <MotionConfig reducedMotion="user">
            <motion.div key={scene} className="app-frame" initial={{opacity:.82}} animate={{opacity:1}} transition={{duration:.2}} dangerouslySetInnerHTML={{__html:markup}}/>
          </MotionConfig>,
        ));
      }});
    },0);
    const onNetwork = () => setOnline(navigator.onLine);
    window.addEventListener('online',onNetwork);
    window.addEventListener('offline',onNetwork);
    return () => {clearTimeout(tick); app?.destroy(); if(view) queueMicrotask(()=>view?.unmount()); window.removeEventListener('online',onNetwork);window.removeEventListener('offline',onNetwork);};
  },[]);
  return <><div ref={mount}/>{!online&&<div className="offline-chip fixed right-4 top-1 z-40 rounded-lg px-2 py-1 text-xs font-bold" role="status">Offline · progress saved here</div>}</>;
}
await loadActiveCourse();
createRoot(document.getElementById('app')!).render(<Wordwild/>);
if(import.meta.env.PROD)registerShell();
