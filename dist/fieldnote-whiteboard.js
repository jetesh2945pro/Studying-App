(() => {
'use strict';
const core=window.FieldnoteBoardCore, $=id=>document.getElementById('wb-'+id), canvas=$('canvas'), ctx=canvas.getContext('2d');
if(!core||!ctx)return;
const key='fieldnote.whiteboard.v1', clone=o=>JSON.parse(JSON.stringify(o)), uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2), papers=['sticky','index','flash'], forms=['line','rect','ellipse'], names={sticky:'Sticky note',index:'Index card',flash:'Flashcard',text:'Text'}, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
let raw={};try{raw=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
let boards=core.sanitizeBoards(raw.boards), meta=raw.meta&&typeof raw.meta==='object'&&!Array.isArray(raw.meta)?Object.assign(Object.create(null),raw.meta):Object.create(null), id=raw.id, tool='pen', selected=null, drag=null, space=false, undo=[],redo=[], camera={x:0,y:0,zoom:1},size={width:0,height:0,ratio:1}, frame=0;
if(!boards.length)boards=[{id:uid(),title:'My whiteboard',objects:[]}];
if(!boards.some(b=>b.id===id))id=boards[0].id;
const board=()=>boards.find(b=>b.id===id), appearance=()=>meta[id]||(meta[id]={grid:'dots',theme:'ivory'}), say=message=>{$('status').textContent=message};
function save(){try{localStorage.setItem(key,JSON.stringify({id,boards,meta}));return true}catch{say('Board is still open, but could not save on this device. Export a PNG before closing.');return false}}
function later(){if(!frame)frame=requestAnimationFrame(draw)}
function draw(){frame=0;const {width,height,ratio}=size;ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);
core.drawGrid(ctx,camera,width,height,appearance().grid);
ctx.translate(camera.x,camera.y);ctx.scale(camera.zoom,camera.zoom);
for(const o of board().objects){if(!drag?.removed?.has(o.id))core.drawObject(ctx,drag?.moved?.id===o.id?drag.moved:o)}
if(drag?.draft)core.drawObject(ctx,drag.draft);
const item=drag?.moved||board().objects.find(o=>o.id===selected);
if(item){const b=core.bounds(item), m=4/camera.zoom;ctx.strokeStyle='#159cb0';ctx.lineWidth=1.4/camera.zoom;ctx.setLineDash([4/camera.zoom,3/camera.zoom]);ctx.strokeRect(b.x-m,b.y-m,b.width+2*m,b.height+2*m);ctx.setLineDash([])}
}
new ResizeObserver(()=>{const r=canvas.getBoundingClientRect();size={width:r.width,height:r.height,ratio:Math.min(devicePixelRatio||1,2)};canvas.width=Math.max(1,Math.round(r.width*size.ratio));canvas.height=Math.max(1,Math.round(r.height*size.ratio));later()}).observe($('stage'));
function buttons(){ $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;for(const id of ['new','library-new'])$(id).disabled=boards.length>=8 }
function refresh(){buttons();shelf();later()}
function change(fn){const before=clone(board().objects);fn(board().objects);if(!save()){board().objects=before;say('Could not save that change. Your last saved board is intact.');refresh();return false}undo.push(before);if(undo.length>24)undo.shift();redo=[];refresh();return true}
function history(from,to){if(!from.length)return;to.push(clone(board().objects));board().objects=from.pop();selected=null;save();refresh()}
$('undo').onclick=()=>history(undo,redo);$('redo').onclick=()=>history(redo,undo);
function selectTool(t){tool=t;$('stage').dataset.tool=t;document.querySelectorAll('[data-wb-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.wbTool===t)));if(t!=='select')selected=null;later()}
document.querySelectorAll('[data-wb-tool]').forEach(b=>b.onclick=()=>selectTool(b.dataset.wbTool));
const library=$('library'), libraryItems=$('library-items');
function boardPreview(item){
 const preview=document.createElement('span');preview.className='wb-library-preview';preview.setAttribute('aria-hidden','true');
 preview.append(document.createElement('i'),document.createElement('i'));
 const img=document.createElement('canvas');img.width=192;img.height=124;preview.append(img);
 const c=img.getContext('2d'), objs=item.objects.slice(-24), appearance=meta[item.id];
 c.fillStyle=appearance?.theme==='graphite'?'#212225':'#f8f3e7';c.fillRect(0,0,192,124);
 if(!objs.length){core.drawGrid(c,{x:0,y:0,zoom:.65},192,124,appearance?.grid||'dots');return preview}
 const bounds=objs.map(core.bounds), x=Math.min(...bounds.map(b=>b.x)), y=Math.min(...bounds.map(b=>b.y)),
   w=Math.max(...bounds.map(b=>b.x+b.width))-x,h=Math.max(...bounds.map(b=>b.y+b.height))-y,z=Math.min(1.2,168/Math.max(1,w),100/Math.max(1,h));
 c.translate((192-w*z)/2,(124-h*z)/2);c.scale(z,z);c.translate(-x,-y);for(const o of objs)core.drawObject(c,o);
 return preview;
}
function showLibrary(){
 libraryItems.replaceChildren();
 const ordered=[...boards].sort((a,b)=>Number(!!meta[b.id]?.pinned)-Number(!!meta[a.id]?.pinned)||(meta[b.id]?.opened||0)-(meta[a.id]?.opened||0));
 for(const item of ordered){
  const row=document.createElement('div');row.className='wb-library-row';
  const open=btn(item.title,()=>{library.close();switchBoard(item.id);canvas.focus()});open.className='wb-library-open';
  const label=document.createElement('span');label.className='wb-library-label';label.textContent=item.title;
  const count=document.createElement('small');count.textContent=item.objects.length+' '+(item.objects.length===1?'item':'items');label.append(count);
  open.replaceChildren(boardPreview(item),label);
  const m=meta[item.id]||(meta[item.id]={grid:'dots',theme:'ivory'});
  const pin=btn(m.pinned?'Unpin':'Pin',()=>{m.pinned=!m.pinned;if(!save())m.pinned=!m.pinned;showLibrary();libraryItems.querySelectorAll('.wb-library-pin').forEach(b=>{if(b.dataset.board===item.id)b.focus()})});pin.className='wb-library-pin';pin.dataset.board=item.id;pin.setAttribute('aria-label',(m.pinned?'Unpin ':'Pin ')+item.title);pin.setAttribute('aria-pressed',String(!!m.pinned));
  row.append(open,pin);libraryItems.append(row);
 }
 buttons();if(!library.open)library.showModal();
}
function resizeOptions(){$('title').value=board().title;$('grid').value=appearance().grid||'dots';$('paper').value=appearance().theme==='graphite'?'graphite':'ivory';$('stage').dataset.theme=$('paper').value}
function switchBoard(next){id=next;selected=null;drag=null;undo=[];redo=[];camera={x:0,y:0,zoom:1};appearance().opened=Date.now();resizeOptions();fit();save();refresh()}
$('boards').onclick=showLibrary;
$('library-close').onclick=()=>library.close();
$('title').onchange=()=>{const prior=board().title;board().title=$('title').value.trim()||'Untitled board';if(!save())board().title=prior;resizeOptions()};
$('new').onclick=$('library-new').onclick=()=>{if(boards.length>=8)return;const next={id:uid(),title:'Whiteboard '+(boards.length+1),objects:[]};boards.push(next);if(library.open)library.close();switchBoard(next.id);$('title').focus();$('title').select()};
const paperToggle=$('paper-toggle'),paperPanel=$('paper-panel');
function setPaperOpen(open,returnFocus=false){paperPanel.hidden=!open;paperToggle.setAttribute('aria-expanded',String(open));if(returnFocus)paperToggle.focus()}
paperToggle.onclick=()=>setPaperOpen(paperPanel.hidden);
document.addEventListener('click',e=>{if(!paperPanel.hidden&&!e.target.closest('.wb-paper-menu'))setPaperOpen(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!paperPanel.hidden){e.preventDefault();setPaperOpen(false,true)}});
$('grid').onchange=()=>{appearance().grid=$('grid').value;save();later()};
$('paper').onchange=()=>{const t=$('paper').value, ink=$('color');if(t==='graphite'&&ink.value==='#18191b')ink.value='#edeef0';if(t==='ivory'&&ink.value==='#edeef0')ink.value='#18191b';appearance().theme=t;$('stage').dataset.theme=t;save();later()};
function point(e){const b=canvas.getBoundingClientRect();return{x:e.clientX-b.left,y:e.clientY-b.top}}
function world(p){const round=n=>Math.round(clamp(n,-99000,99000)*100)/100;return{x:round((p.x-camera.x)/camera.zoom),y:round((p.y-camera.y)/camera.zoom)}}
function zoom(ratio,p={x:size.width/2,y:size.height/2}){const w=world(p);camera.zoom=clamp(camera.zoom*ratio,.12,5);camera.x=p.x-w.x*camera.zoom;camera.y=p.y-w.y*camera.zoom;later()}
function extent(){const all=board().objects.map(core.bounds);if(!all.length)return null;const x=Math.min(...all.map(b=>b.x)),y=Math.min(...all.map(b=>b.y));return{x,y,w:Math.max(...all.map(b=>b.x+b.width))-x,h:Math.max(...all.map(b=>b.y+b.height))-y}}
function fit(){const b=extent();if(!b){camera={x:0,y:0,zoom:1};later();return}const z=clamp(Math.min((size.width-80)/Math.max(1,b.w),(size.height-80)/Math.max(1,b.h),1.5),.12,5);camera={zoom:z,x:(size.width-b.w*z)/2-b.x*z,y:(size.height-b.h*z)/2-b.y*z};later()}
$('fit').onclick=fit;$('zoom-in').onclick=()=>zoom(1.25);$('zoom-out').onclick=()=>zoom(.8);
canvas.addEventListener('wheel',e=>{e.preventDefault();if(e.ctrlKey||e.metaKey)zoom(Math.exp(-e.deltaY*.009),point(e));else{const n=e.deltaMode===1?16:e.deltaMode===2?size.height:1;camera.x-=e.deltaX*n;camera.y-=e.deltaY*n;later()}},{passive:false});
function newObject(type,p){return {id:uid(),type,x:p.x,y:p.y,x2:p.x,y2:p.y,width:Number($('size').value),color:$('color').value,opacity:1,points:[],text:'',answer:'',flipped:false}}
function room(){if(board().objects.length>=500){say('This board is full. Make a new board to keep drawing.');return false}return true}
function pressure(e){return e.pointerType==='pen'?clamp(e.pressure||.1,.1,1):.5}
canvas.onpointerdown=e=>{if(drag||e.button>1)return;e.preventDefault();canvas.focus({preventScroll:true});const screen=point(e),p=world(screen),mode=space||e.button===1?'pan':tool;
const hit=core.hitTest(board().objects,p.x,p.y,7/camera.zoom);
if(names[mode]){if(room())edit(newObject(mode,p),true);return}
if(!['pan','select','eraser'].includes(mode)&&!room())return;
canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,mode,p,screen,cam:{...camera}};
if(mode==='eraser'){drag.removed=new Set();if(hit)drag.removed.add(hit.id)}
else if(mode==='select'){selected=hit?.id||null;drag.original=hit}
else if(mode!=='pan'){const o=newObject(forms.includes(mode)?mode:'stroke',p);if(o.type==='stroke'){o.points.push({...p,p:pressure(e)});if(mode==='highlighter'){o.width=Math.max(8,o.width*3);o.opacity=.34}}drag.draft=o}
later()};
canvas.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const s=point(e), p=world(s), d=drag;let dx=p.x-d.p.x,dy=p.y-d.p.y;
if(d.mode==='pan'){camera.x=d.cam.x+s.x-d.screen.x;camera.y=d.cam.y+s.y-d.screen.y}
if(d.original&&(d.moved||Math.hypot(dx,dy)>3/camera.zoom))d.moved=core.translate(d.original,dx,dy);
if(d.removed){const hit=core.hitTest(board().objects.filter(o=>!d.removed.has(o.id)),p.x,p.y,8/camera.zoom);if(hit)d.removed.add(hit.id)}
if(d.draft){const o=d.draft;o.x2=p.x;o.y2=p.y;if(o.type==='stroke'&&o.points.length<1200){for(const sample of (e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e])){if(o.points.length>=1200)break;const w=world(point(sample)),last=o.points.at(-1);if(Math.hypot(w.x-last.x,w.y-last.y)>.7/camera.zoom)o.points.push({...w,p:pressure(sample)})}}}later()};
canvas.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;
if(d.draft){const used=boards.reduce((n,b)=>n+b.objects.reduce((m,o)=>m+(o.points?.length||0),0),0);if(used+d.draft.points.length>44000)say('Drawing storage is full. Export this board before clearing space.');else change(a=>a.push(d.draft))}
else if(d.removed?.size)change(a=>{for(let n=a.length-1;n>=0;n--)if(d.removed.has(a[n].id))a.splice(n,1)});
else if(d.moved)change(a=>{const i=a.findIndex(o=>o.id===d.moved.id);if(i>=0)a[i]=d.moved});
else if(d.mode==='select'&&d.original?.type==='flash')flip(d.original.id);
later()};
canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(drag?.id===e.pointerId){drag=null;later()}};
canvas.ondblclick=e=>{if(tool!=='select')return;const p=world(point(e)),hit=core.hitTest(board().objects,p.x,p.y);if(hit&&names[hit.type])edit(hit,false)};
const dialog=$('edit'),front=$('front'),answer=$('answer');let target=null, fresh=false;
function edit(obj,isNew){target=obj;fresh=isNew;$('edit-error').textContent='';$('edit-title').textContent=(isNew?'New ':'Edit ')+names[obj.type].toLowerCase();$('front-label').textContent=obj.type==='flash'?'Question':'Text';$('answer-row').hidden=obj.type!=='flash';front.value=obj.text;answer.value=obj.answer;dialog.showModal();front.focus()}
$('cancel').onclick=()=>dialog.close();
$('edit-form').onsubmit=e=>{e.preventDefault();if(!target||!front.value.trim()||(target.type==='flash'&&!answer.value.trim())){(front.value.trim()?answer:front).focus();return}const o={...target,text:front.value.trim(),answer:answer.value.trim()};if(fresh&&papers.includes(o.type)){o.x2=o.x+225;o.y2=o.y+135}const ok=fresh?change(a=>a.push(o)):change(a=>{const i=a.findIndex(v=>v.id===o.id);if(i>=0)a[i]=o});if(!ok){$('edit-error').textContent='Could not save. Your text is still here.';return}dialog.close();selectTool('select');selected=o.id;later()};
function flip(id){const o=board().objects.find(v=>v.id===id);if(o?.type==='flash')change(a=>{a[a.indexOf(o)]={...o,flipped:!o.flipped}})}
function addReview(o){
 const deckKey='aster-study-decks-v1', deckId='fieldnote-board-cards', cardId='wb-'+o.id;
 try{
  const parsed=JSON.parse(localStorage.getItem(deckKey)||'[]');
  if(!Array.isArray(parsed))throw Error('Invalid decks');
  const old=parsed.find(d=>d.id===deckId);
  if(old?.cards?.some(card=>card.id===cardId)){say('This card is already in your Whiteboard review deck.');return}
  if((!old&&parsed.length>=30)||(old?.cards?.length>=100)){say('Your review deck is full. The card is still on this board.');return}
  const deck={id:deckId,name:'Whiteboard flashcards',cards:[{id:cardId,q:o.text.slice(0,500),a:o.answer},...(old?.cards||[])]};
  localStorage.setItem(deckKey,JSON.stringify([...parsed.filter(d=>d.id!==deckId),deck]));
  const link=document.createElement('a');link.href='study.html?deck='+deckId+'#study-drills';link.textContent='Open review deck';$('status').replaceChildren('Added to review. ',link);
 }catch{say('Could not add to review. The card is still on your board.')}
}
function btn(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b}
function shelf(){const host=$('shelf-items'), q=$('shelf-filter').value.trim().toLowerCase();if($('shelf').hidden)return;host.replaceChildren();
const items=board().objects.filter(o=>papers.includes(o.type)&&o.text.toLowerCase().includes(q));
for(const o of items){const row=document.createElement('article');row.className='wb-shelf-card';const kind=document.createElement('small'), content=document.createElement('p'), actions=document.createElement('div');kind.textContent=names[o.type];content.textContent=o.type==='flash'&&o.flipped?o.answer:o.text;
actions.append(btn('Locate',()=>{selectTool('select');selected=o.id;const b=core.bounds(o);camera.x=size.width/2-(b.x+b.width/2)*camera.zoom;camera.y=size.height/2-(b.y+b.height/2)*camera.zoom;later()}),btn('Edit',()=>edit(o,false)));
if(o.type==='flash')actions.append(btn(o.flipped?'Question':'Flip',()=>flip(o.id)));
if(o.type==='flash')actions.append(btn('Add to review',()=>addReview(o)));
row.append(kind,content,actions);host.append(row)}
if(!items.length){const p=document.createElement('p');p.textContent=q?'No matching cards.':'Place a sticky note, index card, or flashcard on this board to store it here.';host.append(p)}
}
$('shelf-toggle').onclick=()=>{const open=$('shelf').hidden;$('shelf').hidden=!open;$('shelf-toggle').setAttribute('aria-expanded',String(open));shelf()};
$('shelf-filter').oninput=shelf;
function dropSelection(){if(!selected)return;const i=board().objects.findIndex(o=>o.id===selected);if(i>=0){selected=null;change(a=>a.splice(i,1))}}
window.addEventListener('keyup',e=>{if(e.code==='Space'){space=false;$('stage').dataset.tool=tool}});window.addEventListener('blur',()=>{space=false;$('stage').dataset.tool=tool});
document.addEventListener('keydown',e=>{if(dialog.open||library.open||e.target.closest('input,textarea,select,[contenteditable]'))return;
if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?history(redo,undo):history(undo,redo)}
if(e.target!==canvas)return;
if(e.code==='Space'){e.preventDefault();space=true;$('stage').dataset.tool='pan'}
if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();dropSelection()}
if(e.key==='Enter'){e.preventDefault();const o=board().objects.find(o=>o.id===selected);if(o?.type==='flash')flip(o.id);else if(o&&names[o.type])edit(o,false);else if(names[tool]&&room())edit(newObject(tool,world({x:size.width/2,y:size.height/2})),true)}
const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(dir){e.preventDefault();const [x,y]=dir,o=board().objects.find(o=>o.id===selected), n=e.shiftKey?30:10;if(o)change(a=>{a[a.indexOf(o)]=core.translate(o,x*n/camera.zoom,y*n/camera.zoom)});else{camera.x-=x*n;camera.y-=y*n;later()}}
});
$('export').onclick=()=>{const b=extent();if(!b){say('Draw or add a card before exporting.');return}const scale=Math.min(1.5,4096/(b.w+48),4096/(b.h+48));const image=document.createElement('canvas');image.width=Math.ceil((b.w+48)*scale);image.height=Math.ceil((b.h+48)*scale);const c=image.getContext('2d');c.fillStyle=appearance().theme==='graphite'?'#212225':'#f8f4e9';c.fillRect(0,0,image.width,image.height);core.drawGrid(c,{x:(24-b.x)*scale,y:(24-b.y)*scale,zoom:scale},image.width,image.height,appearance().grid);c.scale(scale,scale);c.translate(24-b.x,24-b.y);board().objects.forEach(o=>core.drawObject(c,o));image.toBlob(blob=>{if(!blob){say('The image could not be exported.');return}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(board().title.replace(/[^a-z0-9 -]/gi,'').trim()||'Whiteboard')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);say('PNG exported. Flashcards show the currently visible side.')},'image/png')};
resizeOptions();if($('paper').value==='graphite')$('color').value='#edeef0';refresh();if(board().objects.length)setTimeout(fit,70);showLibrary();
})();
