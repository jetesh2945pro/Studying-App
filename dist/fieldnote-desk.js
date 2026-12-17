(()=>{"use strict";
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
function wheelTurn(x,y,mode,height=360){
 const scale=mode===1?16:mode===2?height:1;
 const delta=(Math.abs(x)>Math.abs(y)?x:y)*scale;
 return Number.isFinite(delta)?clamp(delta*.28,-24,24):0;
}
const foldPlace=value=>value.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase().trim();
const matchPlaces=(places,query)=>places.map((place,i)=>[place,i]).filter(([place])=>foldPlace(place[0]+" "+(place[3]||"")).includes(foldPlace(query)));
const wrap=value=>((value+180)%360+360)%360-180;
function guessPosition(x,y,angle,lat,r){
 const u=(x-180)/r,v=(180-y)/r,n=1-u*u-v*v;if(n<0)return null;
 const w=Math.sqrt(n),t=lat*Math.PI/180;
 return [wrap(angle+Math.atan2(u,w*Math.cos(t)-v*Math.sin(t))*180/Math.PI),Math.asin(clamp(v*Math.cos(t)+w*Math.sin(t),-1,1))*180/Math.PI];
}
function distanceKm(a,b){
 const d=Math.PI/180,x=Math.sin((b[1]-a[1])*d/2)**2+Math.cos(a[1]*d)*Math.cos(b[1]*d)*Math.sin((b[0]-a[0])*d/2)**2;
 return 12742*Math.asin(Math.sqrt(clamp(x,0,1)));
}
function arcPoints(a,b){
 const d=Math.PI/180,toVec=([x,y])=>[Math.cos(y*d)*Math.cos(x*d),Math.cos(y*d)*Math.sin(x*d),Math.sin(y*d)];
 const u=toVec(a),v=toVec(b),h=Math.acos(clamp(u.reduce((sum,x,i)=>sum+x*v[i],0),-1,1)),sh=Math.sin(h);
 if(Math.abs(sh)<1e-8)return [];
 return Array.from({length:41},(_,i)=>{const t=i/40,f=Math.sin((1-t)*h)/sh,g=Math.sin(t*h)/sh;
  const [x,y,z]=u.map((q,k)=>q*f+v[k]*g);return [Math.atan2(y,x)/d,Math.atan2(z,Math.hypot(x,y))/d]});
}
if(typeof module!=='undefined'&&module.exports){module.exports={wheelTurn,wrap,matchPlaces,guessPosition,distanceKm,arcPoints};return}
function mount(host){
if(!host||host.dataset.deskReady)return;host.dataset.deskReady="1";
const tools=[["Notebook","index.html#notebook","✎",24,38],["Focus timer","index.html#focus","◴",51,53],["Flashcards","study.html#study-drills","▤",61,24],["Globe",null,"◉",78,64]];
host.classList.add("fn-desk");
host.innerHTML='<h2>Study desk</h2><p>Open a tool or move it to make the desk yours.</p><div class="fn-stage"><div class="fn-thermal" aria-hidden="true"></div><div class="fn-mat" aria-hidden="true"></div></div><button class="fn-reset" type="button">Reset desk</button><p class="fn-status" role="status"></p><dialog class="fn-globe-dialog" aria-label="Explore Earth"><h3>Explore Earth</h3><p>Drag, swipe, or scroll over the globe to rotate it. Tap any point for its coordinates. Search cities separately.</p><canvas width="360" height="360" tabindex="0" aria-label="Interactive globe. Arrow keys rotate, Enter selects the center.">Use the rotation buttons or the city search below.</canvas><div class="fn-globe-tools"></div><label class="fn-globe-places">Search selected cities <input type="search" maxlength="80" placeholder="City or country" autocomplete="off"></label><div class="fn-city-results" aria-label="Matching cities"></div><p class="fn-globe-credit">Coastlines: Natural Earth 1:110m when available.</p><p class="fn-place-info" role="status"></p><div class="fn-pin-tools"><button type="button" class="fn-pin-toggle" disabled>Pin city</button></div><div class="fn-pinned" aria-label="Pinned cities"></div><section class="fn-globe-explore" aria-label="Globe tools"><div class="fn-globe-explore-controls"><button type="button" class="fn-route-start" disabled>Set route start</button><button type="button" class="fn-route-center" disabled>View route</button><button type="button" class="fn-globe-copy" disabled>Copy coordinates</button><button type="button" class="fn-globe-grid" aria-pressed="true">Grid lines</button></div><p class="fn-globe-route" role="status">Choose a city to compare it with another.</p><p class="fn-globe-copied" role="status"></p></section><form class="fn-point-form"><label>Latitude<input type="number" min="-90" max="90" step="any" required name="latitude"></label><label>Longitude<input type="number" min="-180" max="180" step="any" required name="longitude"></label><button>Select point</button></form><form method="dialog"><button>Close</button></form></dialog>';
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
const places=[
 ["Milan",9.19,45.46,"Italy"],["Rome",12.50,41.90,"Italy"],["London",-.13,51.51,"United Kingdom"],["Paris",2.35,48.86,"France"],["Berlin",13.40,52.52,"Germany"],["Madrid",-3.70,40.42,"Spain"],["Oslo",10.75,59.91,"Norway"],["Athens",23.73,37.98,"Greece"],["Istanbul",28.98,41.01,"Türkiye Turkey"],
 ["Cairo",31.24,30.04,"Egypt"],["Lagos",3.38,6.52,"Nigeria"],["Nairobi",36.82,-1.29,"Kenya"],["Cape Town",18.42,-33.92,"South Africa"],["Dakar",-17.45,14.69,"Senegal"],["Addis Ababa",38.75,9.03,"Ethiopia"],["Casablanca",-7.59,33.57,"Morocco"],
 ["Mumbai",72.88,19.08,"India"],["Delhi",77.21,28.61,"India"],["Kochi",76.27,9.93,"India"],["Bengaluru",77.59,12.97,"India Bangalore"],["Tokyo",139.69,35.68,"Japan"],["Seoul",126.98,37.57,"South Korea"],["Beijing",116.41,39.90,"China"],["Singapore",103.82,1.35,"Singapore"],["Bangkok",100.50,13.76,"Thailand"],["Jakarta",106.85,-6.21,"Indonesia"],["Dubai",55.27,25.20,"United Arab Emirates"],
 ["Sydney",151.21,-33.87,"Australia"],["Perth",115.86,-31.95,"Australia"],["Auckland",174.76,-36.85,"New Zealand"],["Suva",178.45,-18.14,"Fiji"],
 ["Charlotte",-80.84,35.23,"North Carolina United States"],["Concord",-80.58,35.41,"North Carolina United States"],["New York",-74.01,40.71,"United States"],["Los Angeles",-118.24,34.05,"United States"],["Chicago",-87.63,41.88,"United States"],["Toronto",-79.38,43.65,"Canada"],["Vancouver",-123.12,49.28,"Canada"],["Mexico City",-99.13,19.43,"Mexico"],
 ["São Paulo",-46.63,-23.55,"Brazil"],["Rio de Janeiro",-43.17,-22.91,"Brazil"],["Buenos Aires",-58.38,-34.60,"Argentina"],["Lima",-77.04,-12.05,"Peru"],["Bogotá",-74.07,4.71,"Colombia"],["Santiago",-70.67,-33.45,"Chile"],["Quito",-78.47,-.18,"Ecuador"]
];
const choice=dialog.querySelector('input[type="search"]'), placeInfo=dialog.querySelector(".fn-place-info"),results=dialog.querySelector(".fn-city-results");
let picked=-1, map=null, mapRequested=false, projected=null;
const pinsKey="fieldnote-globe-pins-v1",pinsBox=dialog.querySelector(".fn-pinned"),pinButton=dialog.querySelector(".fn-pin-toggle");
let custom=null, savedPoints=[];
const pointsKey='fieldnote-globe-points-v1',coordinates=dialog.querySelector('.fn-point-form');
try{const raw=JSON.parse(localStorage.getItem(pointsKey));if(Array.isArray(raw))savedPoints=raw.filter(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[1])<=90&&Math.abs(p[0])<=180)}catch{}
const formatPoint=p=>p[1].toFixed(5)+', '+p[0].toFixed(5);
const hasPoint=p=>savedPoints.some(x=>formatPoint(p)===formatPoint(x));

const explore=dialog.querySelector(".fn-globe-explore"),routeStartButton=explore.querySelector(".fn-route-start"),routeCenter=explore.querySelector(".fn-route-center"),routeText=explore.querySelector(".fn-globe-route"),copyButton=explore.querySelector(".fn-globe-copy"),copyStatus=explore.querySelector(".fn-globe-copied"),gridButton=explore.querySelector(".fn-globe-grid");
let pins=new Set(),routeStart=-1,route=[],gridOn=true;
function renderExplore(){
 const active=places[picked], start=places[routeStart];
 routeStartButton.disabled=!active&&routeStart<0;
 routeStartButton.textContent=routeStart>=0?"Clear route start":"Set route start";
 copyButton.disabled=!active&&!custom;route=[];routeCenter.disabled=true;
 if(start&&active&&picked!==routeStart){
  const a=start.slice(1,3),b=active.slice(1,3),km=distanceKm(a,b);
  route=arcPoints(a,b);routeCenter.disabled=!route.length;
  routeText.textContent=start[0]+" to "+active[0]+" · "+Math.round(km).toLocaleString()+" km ("+Math.round(km*.621371).toLocaleString()+" mi) along the globe.";
 }else routeText.textContent=start?"Starting city: "+start[0]+". Choose another city to compare.":"Choose a city to compare it with another.";
}
routeStartButton.onclick=()=>{routeStart=routeStart>=0?-1:picked;renderExplore();draw()};
routeCenter.onclick=()=>{if(!route.length)return;const mid=route[Math.floor(route.length/2)];angle=mid[0];latitude=clamp(mid[1],-75,75);zoom=1;draw()};
gridButton.onclick=()=>{gridOn=!gridOn;gridButton.setAttribute("aria-pressed",String(gridOn));draw()};
copyButton.onclick=async()=>{const p=places[picked];if(!custom&&!p)return;const coords=formatPoint(custom||p.slice(1,3));
 copyStatus.textContent="Select to copy · "+coords;
 try{await navigator.clipboard.writeText(coords);copyStatus.textContent="Copied "+(custom?"point":p[0])+" · "+coords}

 catch{copyStatus.textContent="Latitude, longitude: "+coords+". You can select and copy these numbers."}
};
try{const saved=JSON.parse(localStorage.getItem(pinsKey));if(Array.isArray(saved))pins=new Set(saved.filter(name=>places.some(p=>p[0]===name)))}catch{}
function renderPins(){
 pinsBox.replaceChildren();
 if(pins.size){const label=document.createElement("span");label.textContent="Pinned: ";pinsBox.append(label)}
 for(const [i,p] of places.entries()){if(!pins.has(p[0]))continue;const b=document.createElement("button");b.type="button";b.textContent=p[0];b.onclick=()=>selectPlace(i,true);pinsBox.append(b)}
 const city=picked<0?"":places[picked][0];pinButton.disabled=!city;pinButton.textContent=pins.has(city)?"Unpin "+city:city?"Pin "+city:"Pin city";
 for(const point of savedPoints){const b=document.createElement('button');b.type='button';b.textContent=formatPoint(point);b.onclick=()=>selectPoint(point,true);pinsBox.append(b)}
 if(custom){pinButton.disabled=false;pinButton.textContent=hasPoint(custom)?'Unpin point':'Pin point'}
}
pinButton.onclick=()=>{if(custom){
 const change=hasPoint(custom)?savedPoints.filter(x=>formatPoint(x)!==formatPoint(custom)):[...savedPoints,custom];
 if(change.length>120){placeInfo.textContent='Remove a pin to save another point.';return}
 try{localStorage.setItem(pointsKey,JSON.stringify(change));savedPoints=change;renderPins();draw()}catch{copyStatus.textContent='Could not save this point.'}
 return;
}
if(picked<0)return;const city=places[picked][0];if(pins.has(city))pins.delete(city);else pins.add(city);try{localStorage.setItem(pinsKey,JSON.stringify([...pins]))}catch{}renderPins();draw()};
function selectPoint(value,rotate=false){
 if(!value)return;
 custom=[wrap(value[0]),value[1]];picked=-1;choice.value='';results.replaceChildren();
 if(rotate){angle=custom[0];latitude=clamp(custom[1],-75,75)}
 coordinates.elements.latitude.value=custom[1].toFixed(5);
 coordinates.elements.longitude.value=custom[0].toFixed(5);
 placeInfo.textContent='Custom point · latitude, longitude · '+formatPoint(custom);
 copyStatus.textContent='';renderPins();renderExplore();draw();
}
coordinates.onsubmit=e=>{e.preventDefault();selectPoint([coordinates.elements.longitude.valueAsNumber,coordinates.elements.latitude.valueAsNumber],true)};





















renderPins();
function selectPlace(i,rotate=false){
 const place=places[i];if(!place)return;
 custom=null;coordinates.reset(); picked=i;renderPins();copyStatus.textContent="";renderExplore();
 if(rotate){angle=place[1];latitude=clamp(place[2],-75,75)}
 placeInfo.textContent=place[0]+" · "+Math.abs(place[2]).toFixed(1)+"° "+(place[2]>=0?"N":"S")+" · "+Math.abs(place[1]).toFixed(1)+"° "+(place[1]>=0?"E":"W");
 draw();
}
function showPlaces(){
 results.replaceChildren();
 const q=choice.value.trim();if(!q)return;
 const matches=matchPlaces(places,q);
 if(!matches.length){results.textContent="No city found in the offline list. Try a nearby city or country.";return}
 for(const [place,i] of matches.slice(0,8)){
  const b=document.createElement("button");b.type="button";b.textContent=place[0];b.onclick=()=>selectPlace(i,true);results.append(b);
 }
}
choice.addEventListener("input",showPlaces);
choice.addEventListener("keydown",e=>{if(e.key==="Enter"&&results.firstElementChild){e.preventDefault();results.firstElementChild.click()}});
function decodeLand(data){
 const {scale,translate}=data.transform;
 const arcs=data.arcs.map(arc=>{let x=0,y=0;return arc.map(([dx,dy])=>{x+=dx;y+=dy;return [x*scale[0]+translate[0],y*scale[1]+translate[1]]})});
 const atlas=document.createElement("canvas");atlas.width=1024;atlas.height=512;
 const c=atlas.getContext("2d",{willReadFrequently:true});
 c.fillStyle="#bcbcbc";
 for(const geometry of data.objects.land.geometries){
  for(const polygon of geometry.type==="MultiPolygon"?geometry.arcs:[geometry.arcs]){
   c.beginPath();
   for(const ring of polygon){
    let first=true;
    for(const id of ring){
     const arc=id<0?arcs[~id].slice().reverse():arcs[id];
     for(const [lon,lat] of arc){const x=(lon+180)*1024/360,y=(90-lat)*512/180;c[first?"moveTo":"lineTo"](x,y);first=false}
    }
    c.closePath();
   }
   c.fill("evenodd");
  }
 }
 return c.getImageData(0,0,1024,512).data;
}
function loadLand(){
 if(mapRequested||!ctx)return;mapRequested=true;
 fetch(new URL("./fieldnote-geo/land-110m.json",document.baseURI)).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
  map=decodeLand(data);dialog.querySelector(".fn-globe-credit").textContent="Coastlines: Natural Earth 1:110m · cities: curated offline list.";if(dialog.open)draw();
 }).catch(()=>{dialog.querySelector(".fn-globe-credit").textContent="Simplified coastlines · cities: curated offline list."});
}
function detailedLand(r){
 if(!projected||projected.r!==r){
  const cells=[];
  for(let y=Math.max(0,Math.floor(180-r));y<Math.min(360,180+r);y++)for(let x=Math.max(0,Math.floor(180-r));x<Math.min(360,180+r);x++){
   const u=(x+.5-180)/r,v=(180-y-.5)/r,n=1-u*u-v*v;if(n<=0)continue;const w=Math.sqrt(n);
   cells.push([u,v,w,(360*y+x)*4,.67+.33*Math.max(0,w*.8-u*.28+v*.24)]);
  }
  const layer=document.createElement("canvas");layer.width=layer.height=360;const paint=layer.getContext("2d");
  projected={r,cells,layer,paint,pixels:paint.createImageData(360,360)};
 }
 const {cells,layer,paint,pixels}=projected,out=pixels.data,ts=Math.sin(latitude*rad),tc=Math.cos(latitude*rad);
 for(const [u,v,w,i,light] of cells){
  const b=Math.asin(clamp(v*tc+w*ts,-1,1));
  const lon=wrap(angle+Math.atan2(u,w*tc-v*ts)/rad);
  const x=(lon+180)*1024/360|0,y=clamp((90-b/rad)*512/180|0,0,511),k=(1024*y+x)*4;
  out[i]=map[k]*light;out[i+1]=map[k+1]*light;out[i+2]=map[k+2]*light;out[i+3]=map[k+3];
 }
 paint.putImageData(pixels,0,0);ctx.drawImage(layer,0,0);
}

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
const sea=ctx.createRadialGradient(130,110,10,180,180,r*1.1);sea.addColorStop(0,"#494949");sea.addColorStop(1,"#242424");ctx.fillStyle=sea;ctx.fillRect(0,0,360,360);
if(map) detailedLand(r);else{ctx.fillStyle="#bcbcbc";for(const p of land)trace(p,r,true);}
if(gridOn){ctx.strokeStyle="#ffffff30";ctx.lineWidth=.65;
for(let l=-180;l<180;l+=30){const pts=[];for(let b=-89;b<=89;b+=2)pts.push([l,b]);trace(pts,r,false)}
for(let b=-60;b<=60;b+=30){const pts=[];for(let l=-180;l<=180;l+=4)pts.push([l,b]);trace(pts,r,false)}
}
if(route.length){
 const paintRoute=(stroke,width)=>{let pen=false;ctx.beginPath();for(const p of route){const [x,y,z]=point(...p);if(z<0){pen=false;continue}ctx[pen?"lineTo":"moveTo"](180+x*r,180-y*r);pen=true}ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()};
 paintRoute("#141414",4);paintRoute("#f3f3f3",1.75);
}
function marker(lon,lat,color,size){const m=point(lon,lat);if(m[2]<.03)return;ctx.beginPath();ctx.arc(180+m[0]*r,180-m[1]*r,size,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle="#181818";ctx.lineWidth=1.2;ctx.stroke()}
for(const [i,p] of places.entries())marker(p[1],p[2],i===picked||i===routeStart?"#ffffff":pins.has(p[0])?"#e2e2e2":"#656565",i===picked||i===routeStart?5.7:pins.has(p[0])?4.8:3.1);
for(const point of savedPoints)marker(...point,"#eaeaea",4);
if(custom)marker(...custom,"#ff8068",6);





ctx.restore();ctx.strokeStyle="#d0d0d0";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(180,180,r,0,Math.PI*2);ctx.stroke();
}
const turn=(dx,dy=0)=>{angle=wrap(angle+dx);latitude=clamp(latitude+dy,-75,75);draw()};
for(const [name,callback] of [["Left",()=>turn(-15)],["Right",()=>turn(15)],["Up",()=>turn(0,15)],["Down",()=>turn(0,-15)],["Zoom in",()=>{zoom=Math.min(1.4,zoom+.1);draw()}],["Zoom out",()=>{zoom=Math.max(.65,zoom-.1);draw()}],["Reset globe",()=>{angle=latitude=0;zoom=1;custom=null;coordinates.reset();picked=routeStart=-1;choice.value="";showPlaces();placeInfo.textContent=copyStatus.textContent="";renderPins();renderExplore();draw()}]]){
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
 if(e.key==="Enter"||e.key===" "){e.preventDefault();selectPoint([angle,latitude]);return}if(!delta)return;e.preventDefault();turn(...delta);
});
let spin;
canvas.addEventListener("pointerdown",e=>{if(!e.isPrimary||e.button!==0)return;spin={x:e.clientX,y:e.clientY,moved:0,id:e.pointerId};if(e.isTrusted)canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener("pointermove",e=>{if(!spin||spin.id!==e.pointerId)return;const dx=e.clientX-spin.x,dy=e.clientY-spin.y;spin.moved+=Math.hypot(dx,dy);if(spin.moved>4)turn(-dx*.65,dy*.5);spin.x=e.clientX;spin.y=e.clientY});
canvas.addEventListener("pointerup",e=>{
 if(spin?.id!==e.pointerId)return;
 const motion=spin.moved+Math.hypot(e.clientX-spin.x,e.clientY-spin.y);spin=null;
 if(motion>4)return;
 const b=canvas.getBoundingClientRect();
 const x=(e.clientX-b.left-canvas.clientLeft)*360/(b.width-2*canvas.clientLeft);
 const y=(e.clientY-b.top-canvas.clientTop)*360/(b.height-2*canvas.clientTop);
 selectPoint(guessPosition(x,y,angle,latitude,147*zoom));
});


for(const event of ["pointercancel","lostpointercapture"])canvas.addEventListener(event,()=>spin=null);
const openGlobe=(from)=>{if(dialog.open)return;opener=from;dialog.showModal();loadLand();draw();canvas.focus({preventScroll:true})};
host.addEventListener("fieldnote:open-globe",e=>openGlobe(e.detail));
dialog.addEventListener("close",()=>{spin=null;opener?.focus({preventScroll:true})});
const sizing=document.createElement("label"),size=document.createElement("input");
sizing.textContent='Object size ';size.type="range";size.min="85";size.max="120";size.value="100";
try{size.value=localStorage.getItem('fieldnote-desk-scale-v1')||'100'}catch{}
const resize=()=>stage.style.setProperty('--desk-size',Number(size.value)/100);
size.oninput=resize;size.onchange=()=>{try{localStorage.setItem('fieldnote-desk-scale-v1',size.value)}catch{status.textContent='Could not save size.'}};
sizing.append(size);stage.after(sizing);resize();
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
host.querySelector(".fn-reset").addEventListener("click",()=>{size.value="100";resize();size.onchange();objects.forEach(reset=>reset());layout=[];try{localStorage.removeItem("fieldnote-desk-v1")}catch{}status.textContent="Study desk reset."});
}
window.FieldnoteDesk={mount};})();

