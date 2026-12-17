/* Run before any store opens. The fictional workspace lives only in this tab. */
(()=>{
 'use strict';
 const marker='fieldnote-try-sample',prefix='fieldnote-sample:';
 let sandbox=false;
 try{sandbox=sessionStorage.getItem(marker)==='yes'}catch{}
 if(sandbox){
  const isolated={
   getItem:k=>sessionStorage.getItem(prefix+k),
   setItem:(k,v)=>sessionStorage.setItem(prefix+k,v),
   removeItem:k=>sessionStorage.removeItem(prefix+k),
   key:i=>Object.keys(sessionStorage).filter(k=>k.startsWith(prefix))[i]?.slice(prefix.length)??null,
   get length(){return Object.keys(sessionStorage).filter(k=>k.startsWith(prefix)).length}
  };
  try{
   Object.defineProperty(window,'localStorage',{value:isolated,configurable:true});
   window.addEventListener('storage',e=>{if(e.storageArea!==sessionStorage)e.stopImmediatePropagation()},true);
  }catch{sessionStorage.removeItem(marker);location.reload();return}
  document.documentElement.dataset.sample='yes';
 }
 window.FieldnoteProfile={sandbox,enter(course){
  sessionStorage.setItem(prefix+'fieldnote-syllabus-v1',JSON.stringify(course));
  sessionStorage.setItem(marker,'yes');
  location.reload();
 },exit(){
  sessionStorage.removeItem(marker);
  for(const k of Object.keys(sessionStorage))if(k.startsWith(prefix))sessionStorage.removeItem(k);
  location.replace('index.html#diary');
 }};
 window.addEventListener('pageshow',e=>{
  try{if(e.persisted&&sandbox!==(sessionStorage.getItem(marker)==='yes'))location.reload()}catch{}
 });
})();
