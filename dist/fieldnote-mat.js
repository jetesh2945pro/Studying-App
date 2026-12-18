(()=>{"use strict";
function mount(host){
 const stage=host?.querySelector(".fn-stage"),mat=stage?.querySelector(".fn-mat");
 if(!mat||stage.classList.contains("fn-front-mat"))return;
 stage.classList.add("fn-front-mat");
 mat.removeAttribute("aria-hidden");
 const lines=[],columns=16,rows=11,pad=18,step=19,w=2*pad+columns*step,h=2*pad+rows*step;
 const line=(x,y,a,b,opacity,width)=>lines.push('<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke-opacity="'+opacity+'" stroke-width="'+width+'"/>');
 const label=(x,y,t)=>lines.push('<text x="'+x+'" y="'+y+'" text-anchor="middle">'+t+'</text>');
 for(let i=0;i<=columns;i++){const x=pad+i*step;line(x,pad,x,h-pad,i%4?.46:.85,i%4?.5:1);label(x,12,i);label(x,h-5,i)}
 for(let i=0;i<=rows;i++){const y=pad+i*step;line(pad,y,w-pad,y,i%4?.46:.85,i%4?.5:1);label(8,y+2,i);label(w-8,y+2,i)}
 for(let i=0;i<=columns*4;i++){const x=pad+i*step/4,k=i%4?3:6;line(x,0,x,k,.88,.6);line(x,h-k,x,h,.88,.6)}
 for(let i=0;i<=rows*4;i++){const y=pad+i*step/4,k=i%4?3:6;line(0,y,k,y,.88,.6);line(w-k,y,w,y,.88,.6)}
 mat.insertAdjacentHTML("afterbegin",'<svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" aria-hidden="true" focusable="false"><g stroke="#d9f6e5" fill="none">'+lines.join("").replaceAll("<text ","<text stroke=\"none\" ")+'</g></svg>');
 const status=host.querySelector(".fn-status"),key="fieldnote-mat-v1";
 mat.tabIndex=0;mat.setAttribute("aria-label","Cutting mat — drag or use arrow keys to move");
 let position=[0,0],origin=null;
 const clamp=(n,l)=>Math.max(-l,Math.min(l,Math.round(n/4)*4));
 function move(x,y,save){
   position=[clamp(x,stage.clientWidth*.045),clamp(y,stage.clientHeight*.065)];
   mat.style.setProperty("--mat-x",position[0]+"px");mat.style.setProperty("--mat-y",position[1]+"px");
   if(save){try{localStorage.setItem(key,JSON.stringify(position))}catch{}if(status)status.textContent="Cutting mat moved."}
 }
 try{const saved=JSON.parse(localStorage.getItem(key));if(Array.isArray(saved)&&saved.length===2&&saved.every(Number.isFinite))move(...saved,false)}catch{}
 mat.addEventListener("keydown",e=>{if(e.target!==mat)return;const n={ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-4],ArrowDown:[0,4]}[e.key];if(!n)return;e.preventDefault();move(position[0]+n[0],position[1]+n[1],true)});
 mat.addEventListener("pointerdown",e=>{if(e.button!==0||e.target.closest(".fn-object,.fn-mat-resize"))return;mat.focus({preventScroll:true});origin=[e.clientX,e.clientY,...position];try{mat.setPointerCapture(e.pointerId)}catch{}mat.classList.add("fn-mat-moving")});
 mat.addEventListener("pointermove",e=>{if(origin)move(origin[2]+e.clientX-origin[0],origin[3]+e.clientY-origin[1],false)});
 for(const type of ["pointerup","pointercancel","lostpointercapture"])mat.addEventListener(type,()=>{if(!origin)return;origin=null;mat.classList.remove("fn-mat-moving");move(...position,true)});
 const sizeKey='fieldnote-mat-size-v1';
 let dims=[86,80],sizing=null;try{const saved=JSON.parse(localStorage.getItem(sizeKey));if(Array.isArray(saved)&&saved.length===2&&saved.every(Number.isFinite))dims=saved}catch{}
 function size(x,y,save){dims=[Math.max(76,Math.min(90,x)),Math.max(68,Math.min(86,y))];mat.style.width=dims[0]+'%';mat.style.height=dims[1]+'%';mat.style.left=(100-dims[0])/2+'%';mat.style.top=(100-dims[1])/2+'%';mat.style.right='auto';mat.style.bottom='auto';stage.dispatchEvent(new Event('fieldnote-desk-resize'));if(save){try{localStorage.setItem(sizeKey,JSON.stringify(dims))}catch{}status.textContent='Cutting mat resized.'}}
 for(const [hx,hy,edge] of [[-1,-1,'nw'],[1,-1,'ne'],[-1,1,'sw'],[1,1,'se']]){
 const corner=document.createElement("button");corner.type='button';corner.className='fn-mat-resize fn-corner-'+edge;corner.setAttribute('aria-label','Resize cutting mat '+edge+' corner by dragging or using arrow keys');mat.append(corner);
 corner.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();corner.focus({preventScroll:true});sizing=[e.clientX,e.clientY,...dims];try{corner.setPointerCapture(e.pointerId)}catch{}});
 corner.addEventListener('pointermove',e=>{if(sizing)size(sizing[2]+hx*200*(e.clientX-sizing[0])/stage.clientWidth,sizing[3]+hy*200*(e.clientY-sizing[1])/stage.clientHeight,false)});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])corner.addEventListener(ev,()=>{if(!sizing)return;sizing=null;size(...dims,true)});
 corner.addEventListener('keydown',e=>{const d={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[e.key];if(!d)return;e.preventDefault();size(dims[0]+d[0],dims[1]+d[1],true)});
 }
 size(...dims,false);
 host.querySelector(".fn-reset")?.addEventListener("click",()=>{move(0,0,false);size(86,80,false);try{localStorage.removeItem(key);localStorage.removeItem(sizeKey)}catch{}});

 window.addEventListener("resize",()=>move(...position,false),{passive:true});
}
window.FieldnoteMat={mount};
})();
