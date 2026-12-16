'use strict';
(() => {
 const $=id=>document.getElementById('coach'+id), panel=$('Panel'), title=$('MoveHandle'), grip=$('ResizeHandle'), reset=$('ResetWindow');
 if(!panel||!title||!grip||!reset)return;
 const header=title.closest('header'), key='fieldnote-chat-window-v1', compact=matchMedia('(max-width:640px),(max-height:430px)'), edge=8;
 const fields=['left','top','width','height'];
 const valid=g=>g&&fields.every(k=>Number.isFinite(g[k]));
 let preferred=null, action=null;
 try{const p=JSON.parse(localStorage.getItem(key)||'null');if(valid(p))preferred=p}catch{}
 const viewport=()=>({w:document.documentElement.clientWidth,h:document.documentElement.clientHeight});
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 const rect=()=>{const {left,top,width,height}=panel.getBoundingClientRect();return {left,top,width,height}};
 function fitted(g, resizing=false){
  const {w,h}=viewport(),roomW=Math.max(1,w-2*edge),roomH=Math.max(1,h-2*edge);
  const minW=Math.min(325,roomW),minH=Math.min(320,roomH);
  const left=resizing?clamp(g.left,edge,w-edge-minW):g.left;
  const top=resizing?clamp(g.top,edge,h-edge-minH):g.top;
  const width=clamp(g.width,minW,resizing?Math.min(roomW,w-edge-left):roomW);
  const height=clamp(g.height,minH,resizing?Math.min(roomH,h-edge-top):roomH);
  return {left:clamp(left,edge,w-edge-width),top:clamp(top,edge,h-edge-height),width,height};
 }
 function resizeFromCorner(base,dx,dy){
  const right=base.left+base.width,bottom=base.top+base.height;
  const left=clamp(base.left+dx,edge,right-Math.min(325,right-edge));
  const top=clamp(base.top+dy,edge,bottom-Math.min(320,bottom-edge));
  return fitted({left,top,width:right-left,height:bottom-top});
 }
 function apply(g){
  panel.classList.toggle('coach-positioned',Boolean(g)&&!compact.matches);
  for(const k of fields){if(g&&!compact.matches)panel.style.setProperty('--coach-'+k,Math.round(g[k])+'px');else panel.style.removeProperty('--coach-'+k)}
 }
 function persist(g){preferred=g;try{if(g)localStorage.setItem(key,JSON.stringify(g));else localStorage.removeItem(key)}catch{}}
 function layout(){if(panel.hidden)return;apply(preferred?fitted(preferred):null)}
 function defaults(){action=null;persist(null);apply(null)}
 reset.onclick=defaults;
 function start(event, resizing){
  if(compact.matches||event.button!==0||action||(!resizing&&event.target.closest('button,a,input,textarea')))return;
  const handle=event.currentTarget;const base=fitted(rect());
  action={id:event.pointerId,x:event.clientX,y:event.clientY,base,handle,resizing,next:null};
  handle.setPointerCapture(event.pointerId);
  if(resizing){event.preventDefault();grip.focus({preventScroll:true})}
 }
 function pointerMove(event){
  if(action?.id!==event.pointerId)return;
  const a=action,dx=event.clientX-a.x,dy=event.clientY-a.y;
  if(!a.next&&Math.hypot(dx,dy)<3)return;
  const g={...a.base,left:a.base.left+dx,top:a.base.top+dy};
  a.next=a.resizing?resizeFromCorner(a.base,dx,dy):fitted(g);apply(a.next);event.preventDefault();
 }
 function finish(event){if(action?.id!==event.pointerId)return;const a=action;action=null;if(a.next)persist(a.next)}
 for(const [node,resize] of [[header,false],[grip,true]]){
  node.addEventListener('pointerdown',e=>start(e,resize));node.addEventListener('pointermove',pointerMove);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(type,finish);
 }
 function keyboard(event,resizing){
  if(compact.matches||event.altKey||event.metaKey||event.ctrlKey)return;
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
  if(event.key==='Home'){event.preventDefault();defaults();return}
  if(!delta)return;
  event.preventDefault();const step=event.shiftKey?32:8,g=rect();
  const [dx,dy]=delta.map(v=>v*step);
  const result=resizing?resizeFromCorner(g,dx,dy):fitted({...g,left:g.left+dx,top:g.top+dy});apply(result);persist(result);
 }
 title.addEventListener('keydown',e=>keyboard(e,false));grip.addEventListener('keydown',e=>keyboard(e,true));
 compact.addEventListener('change',()=>{title.tabIndex=compact.matches?-1:0;layout()});
 title.tabIndex=compact.matches?-1:0;
 addEventListener('resize',layout);
 new MutationObserver(layout).observe(panel,{attributes:true,attributeFilter:['hidden']});
 layout();
})();
