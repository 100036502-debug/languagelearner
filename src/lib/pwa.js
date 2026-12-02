export function registerShell(){
 if(!('serviceWorker' in navigator)||!isSecureContext)return;
 const install=()=>navigator.serviceWorker.register('/sw.js').catch(()=>{});
 if(document.readyState==='complete')void install();else window.addEventListener('load',install,{once:true});
}
