(()=>{"use strict";
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
function wheelTurn(x,y,mode,height=360){
 const scale=mode===1?16:mode===2?height:1;
 const delta=(Math.abs(x)>Math.abs(y)?x:y)*scale;
 return Number.isFinite(delta)?clamp(delta*.28,-24,24):0;
}
const wrap=value=>((value+180)%360+360)%360-180;
if(typeof module!=='undefined'&&module.exports){module.exports={wheelTurn,wrap};return}
function mount(host){
if(!host||host.dataset.deskReady)return;host.dataset.deskReady="1";
const tools=[["Notebook","/#notebook","✎",24,38],["Focus timer","/#focus","◴",51,53],["Flashcards","/study#study-drills","▤",61,24],["Globe",null,"◉",78,64]];
host.classList.add("fn-desk");
host.innerHTML='<h2>Study desk</h2><p>Open a tool or move it to make the desk yours.</p><div class="fn-stage"><div class="fn-thermal" aria-hidden="true"></div><div class="fn-mat" aria-hidden="true"></div></div><button class="fn-reset" type="button">Reset desk</button><p class="fn-status" role="status"></p><dialog class="fn-globe-dialog" aria-label="Explore Earth"><h3>Explore Earth</h3><p>Drag, swipe, or scroll over the globe to rotate it. Click a marker or choose a place below.</p><canvas width="360" height="360" tabindex="0" aria-label="Globe with approximate continent outlines. Use the arrow keys to rotate.">Use the rotation buttons or the place picker below.</canvas><div class="fn-globe-tools"></div><label class="fn-globe-places">Explore a place <select><option value="">Choose a place</option></select></label><p class="fn-place-info" role="status"></p><form method="dialog"><button>Close</button></form></dialog>';
const stage=host.querySelector(".fn-stage"), status=host.querySelector(".fn-status"), dialog=host.querySelector("dialog");
let layout=[];try{layout=JSON.parse(localStorage.getItem("fieldnote-desk-v1"))||[];if(!Array.isArray(layout))layout=[]}catch{}
let angle=0,latitude=0,zoom=1,opener;
const canvas=dialog.querySelector("canvas"),ctx=canvas.getContext("2d");
const land=[
[[-167,65],[-143,70],[-125,72],[-104,75],[-79,74],[-58,58],[-57,48],[-68,45],[-76,34],[-82,24],[-88,18],[-84,10],[-99,21],[-114,31],[-124,49],[-140,56]],
[[-80,8],[-70,12],[-61,9],[-50,2],[-35,-7],[-37,-16],[-48,-29],[-57,-39],[-67,-55],[-74,-46],[-72,-30],[-79,-15]],
[[-72,60],[-52,59],[-28,71],[-24,82],[-49,84],[-66,78]],
[[-17,35],[1,38],[13,33],[28,31],[34,26],[40,13],[51,10],[43,-9],[36,-20],[32,-30],[19,-35],[12,-24],[9,-6],[-2,5],[-13,8],[-17,16]],
[[-11,36],[-8,44],[-5,51],[6,55],[13,61],[18,70],[36,70],[58,74],[82,76],[106,75],[123,72],[141,73],[169,68],[179,64],[151,58],[135,48],[142,40],[127,33],[121,21],[111,14],[104,6],[96,17],[87,23],[80,8],[72,17],[68,24],[57,25],[45,36],[36,42],[26,38],[15,43],[5,43]],
[[113,-22],[122,-15],[133,-12],[142,-18],[154,-27],[152,-37],[143,-39],[132,-32],[116,-34]],
[[96,4],[109,1],[119,-4],[132,-5],[144,-8],[153,-4],[142,-1],[126,3],[109,7]],
[[166,-35],[178,-38],[172,-46],[166,-47]],
[[-179,-78],[-120,-74],[-60,-80],[0,-74],[60,-77],[120,-72],[179,-78],[179,-89],[-179,-89]]
];
const rad=Math.PI/180;
const places=[["Milan",9.19,45.46],["Cairo",31.24,30.04],["Mumbai",72.88,19.08],["Tokyo",139.69,35.68],["Sydney",151.21,-33.87],["New York",-74.01,40.71],["São Paulo",-46.63,-23.55]];
const choice=dialog.querySelector("select"), placeInfo=dialog.querySelector(".fn-place-info");
let picked=-1;
function selectPlace(i,rotate=false){
  const place=places[i];if(!place)return;
  picked=i;choice.value=String(i);
  if(rotate){angle=place[1];latitude=Math.max(-75,Math.min(75,place[2]))}
  placeInfo.textContent=place[0]+" · "+Math.abs(place[2]).toFixed(1)+"° "+(place[2]>=0?"N":"S")+" · "+Math.abs(place[1]).toFixed(1)+"° "+(place[1]>=0?"E":"W");
  draw();
}
for(const [i,p] of places.entries()){const option=document.createElement("option");option.value=String(i);option.textContent=p[0];choice.append(option)}
choice.addEventListener("change",()=>{if(choice.value)selectPlace(Number(choice.value),true);else{picked=-1;placeInfo.textContent="";draw()}});

function point(lon,lat){
const l=(lon-angle)*rad,b=lat*rad,t=latitude*rad;
return [Math.cos(b)*Math.sin(l),Math.sin(b)*Math.cos(t)-Math.cos(b)*Math.cos(l)*Math.sin(t),Math.sin(b)*Math.sin(t)+Math.cos(b)*Math.cos(l)*Math.cos(t)]
}
function trace(points,r,fill){
let pen=false;ctx.beginPath();
for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];for(let j=0;j<12;j++){const p=point(a[0]+(b[0]-a[0])*j/12,a[1]+(b[1]-a[1])*j/12);const f=180+p[0]*r,g=180-p[1]*r;if(p[2]<-.01){pen=false;continue}if(pen)ctx.lineTo(f,g);else ctx.moveTo(f,g);pen=true}}
if(fill)ctx.fill();else ctx.stroke();
}
function draw(){
if(!ctx)return;canvas.dataset.longitude=String(Math.round(angle*10)/10);const r=147*zoom;ctx.clearRect(0,0,360,360);ctx.save();ctx.beginPath();ctx.arc(180,180,r,0,Math.PI*2);ctx.clip();
const sea=ctx.createRadialGradient(130,110,10,180,180,r*1.1);sea.addColorStop(0,"#10698a");sea.addColorStop(1,"#142c47");ctx.fillStyle=sea;ctx.fillRect(0,0,360,360);
ctx.strokeStyle="#8ddbf44a";ctx.lineWidth=.65;
for(let l=-180;l<180;l+=30){const pts=[];for(let b=-89;b<=89;b+=2)pts.push([l,b]);trace(pts,r,false)}
for(let b=-60;b<=60;b+=30){const pts=[];for(let l=-180;l<=180;l+=4)pts.push([l,b]);trace(pts,r,false)}
ctx.fillStyle="#79c9a2";for(const p of land)trace(p,r,true);
for(const [i,p] of places.entries()){const m=point(p[1],p[2]);if(m[2]<.13)continue;ctx.beginPath();ctx.arc(180+m[0]*r,180-m[1]*r,i===picked?5:3.4,0,Math.PI*2);ctx.fillStyle=i===picked?"#fff3a4":"#fb975d";ctx.fill()}
ctx.restore();ctx.strokeStyle="#a6d6e9";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(180,180,r,0,Math.PI*2);ctx.stroke();
}
const turn=(dx,dy=0)=>{angle=wrap(angle+dx);latitude=clamp(latitude+dy,-75,75);draw()};
for(const [name,callback] of [["Left",()=>turn(-15)],["Right",()=>turn(15)],["Up",()=>turn(0,15)],["Down",()=>turn(0,-15)],["Zoom in",()=>{zoom=Math.min(1.4,zoom+.1);draw()}],["Zoom out",()=>{zoom=Math.max(.65,zoom-.1);draw()}],["Reset globe",()=>{angle=latitude=0;zoom=1;picked=-1;choice.value="";placeInfo.textContent="";draw()}]]){
 const b=document.createElement("button");b.type="button";b.textContent=name;b.addEventListener("click",callback);dialog.querySelector(".fn-globe-tools").append(b);
}
canvas.addEventListener("wheel",e=>{
 if(!dialog.open||e.ctrlKey||e.metaKey)return;
 const delta=wheelTurn(e.deltaX,e.deltaY,e.deltaMode,canvas.clientHeight);
 if(!delta)return;e.preventDefault();turn(delta);
},{passive:false});
canvas.addEventListener("keydown",e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 const delta={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,12],ArrowDown:[0,-12]}[e.key];
 if(!delta)return;e.preventDefault();turn(...delta);
});
let spin;
canvas.addEventListener("pointerdown",e=>{if(!e.isPrimary||e.button!==0)return;spin={x:e.clientX,y:e.clientY,moved:0,id:e.pointerId};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener("pointermove",e=>{if(!spin||spin.id!==e.pointerId)return;const dx=e.clientX-spin.x,dy=e.clientY-spin.y;spin.moved+=Math.hypot(dx,dy);if(spin.moved>4)turn(-dx*.65,dy*.5);spin.x=e.clientX;spin.y=e.clientY});
canvas.addEventListener("pointerup",e=>{if(spin?.id!==e.pointerId)return;if(spin.moved<5){const b=canvas.getBoundingClientRect(), x=(e.clientX-b.left)*360/b.width,y=(e.clientY-b.top)*360/b.height;let best=-1,d=17;
for(const [i,p] of places.entries()){const m=point(p[1],p[2]),dist=Math.hypot(180+m[0]*147*zoom-x,180-m[1]*147*zoom-y);if(m[2]>=.13&&dist<d){d=dist;best=i}}
if(best>=0)selectPlace(best)}spin=null});
for(const event of ["pointercancel","lostpointercapture"])canvas.addEventListener(event,()=>spin=null);
const openGlobe=(from)=>{if(dialog.open)return;opener=from;dialog.showModal();draw();canvas.focus({preventScroll:true})};
host.addEventListener("fieldnote:open-globe",e=>openGlobe(e.detail));
dialog.addEventListener("close",()=>{spin=null;opener?.focus({preventScroll:true})});
const objects=tools.map(([name,link,icon,x,y],i)=>{
const node=document.createElement("div");node.className="fn-object fn-object-"+i;
const open=document.createElement(link?"a":"button");if(link)open.href=link;else{open.type="button";open.addEventListener("click",()=>openGlobe(open))}open.className="fn-open";open.innerHTML='<span aria-hidden="true">'+icon+'</span><strong>'+name+'</strong>';
const grip=document.createElement("button");grip.type="button";grip.className="fn-grip";grip.textContent="⠿";grip.setAttribute("aria-label","Move "+name+" with arrow keys or drag");
node.append(open,grip);stage.append(node);
let pos=[x,y],drag;
const apply=(a,b,save)=>{pos=[Math.max(13,Math.min(87,Math.round(a/2)*2)),Math.max(15,Math.min(83,Math.round(b/2)*2))];node.style.left=pos[0]+"%";node.style.top=pos[1]+"%";if(save){layout[i]=pos;try{localStorage.setItem("fieldnote-desk-v1",JSON.stringify(layout))}catch{}status.textContent=name+" moved."}};
const old=layout[i];apply(...(Array.isArray(old)&&old.length===2&&old.every(Number.isFinite)?old:[x,y]),false);
grip.addEventListener("keydown",e=>{const delta={ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-4],ArrowDown:[0,4]}[e.key];if(!delta)return;e.preventDefault();apply(pos[0]+delta[0],pos[1]+delta[1],true)});
grip.addEventListener("pointerdown",e=>{drag=[e.clientX,e.clientY,...pos];node.classList.add("fn-held");stage.classList.add("fn-moving");grip.setPointerCapture(e.pointerId)});
grip.addEventListener("pointermove",e=>{if(!drag)return;const bounds=stage.getBoundingClientRect();apply(drag[2]+100*(e.clientX-drag[0])/bounds.width,drag[3]+100*(e.clientY-drag[1])/bounds.height,false)});
for(const event of ["pointerup","pointercancel","lostpointercapture"])grip.addEventListener(event,()=>{if(!drag)return;drag=null;node.classList.remove("fn-held");stage.classList.remove("fn-moving");apply(...pos,true)});
return()=>apply(x,y,false);
});
host.querySelector(".fn-reset").addEventListener("click",()=>{objects.forEach(reset=>reset());layout=[];try{localStorage.removeItem("fieldnote-desk-v1")}catch{}status.textContent="Study desk reset."});
}
window.FieldnoteDesk={mount};})();

