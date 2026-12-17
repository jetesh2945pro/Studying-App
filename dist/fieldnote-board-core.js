((root,make)=>{const api=make();if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FieldnoteBoardCore=api})(globalThis,()=>{
"use strict";
const C=(n,a,b)=>Math.max(a,Math.min(b,n)), F=(n,d=0)=>typeof n==="number"&&Number.isFinite(n)?n:d,
xy=n=>C(F(n),-100000,100000), list=a=>Array.isArray(a)?a:[], str=(s,n)=>typeof s==="string"?s.slice(0,n):"",
col=s=>/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(str(s,30))?s:"#edeef0",
paper=new Set(["sticky","index","flash"]), types=new Set(["stroke","line","rect","ellipse","text",...paper]);
function ids(s,key,set){let v=str(s,80)||key, suffix=0;while(set.has(v))v=key+"-"+(++suffix);set.add(v);return v}
function sanitizeBoards(input){
 let budget=44000;const seen=new Set();
 return list(input).slice(0,8).filter(b=>b&&typeof b==="object").map((b,j)=>{
 const used=new Set(),objects=[];
 for(const [i,o] of list(b.objects).slice(0,500).entries()){
 if(!o||!types.has(o.type))continue;
 const points=o.type==="stroke"?list(o.points).slice(0,Math.min(1200,budget)).filter(p=>p&&typeof p==="object").map(p=>({x:xy(p.x),y:xy(p.y),p:C(F(p.p,.5),0,1)})):[];
 budget-=points.length;if(o.type==="stroke"&&!points.length)continue;
 objects.push({id:ids(o.id,"object-"+i,used),type:o.type,color:col(o.color),width:C(F(o.width,2),.5,80),x:xy(o.x),y:xy(o.y),x2:xy(F(o.x2,F(o.x))),y2:xy(F(o.y2,F(o.y))),points,text:str(o.text,paper.has(o.type)?1000:4000),answer:str(o.answer,1000),flipped:o.flipped===true,opacity:C(F(o.opacity,1),.02,1)});
 }
 return{id:ids(b.id,"board-"+j,seen),title:str(b.title??b.name,100).trim()||"Untitled board",objects};
 });
}
const sz=o=>Math.max(12,o.width*5);
function box(a,b,c,d,p=0){return{x:Math.min(a,c)-p,y:Math.min(b,d)-p,width:Math.abs(a-c)+2*p,height:Math.abs(b-d)+2*p}}
function bounds(o){
 const {x,y,x2,y2,type,width}=o;
 if(type==="text"){const rows=(o.text||"").split("\n");return{x,y,width:sz(o)*.87*Math.max(1,...rows.map(s=>s.length)),height:sz(o)*1.25*rows.length}}
 if(type==="stroke"&&o.points?.length){const ps=o.points;return box(Math.min(...ps.map(p=>p.x)),Math.min(...ps.map(p=>p.y)),Math.max(...ps.map(p=>p.x)),Math.max(...ps.map(p=>p.y)),width*.61)}
 return box(x,y,x2,y2,paper.has(type)?0:width/2);
}
function write(ctx,text,x,y,w,h,size){
 const rows=[];ctx.font=size+"px system-ui,sans-serif";ctx.textBaseline="top";
 for(const paragraph of (text||"").split("\n")){
 let row="";for(const word of paragraph.split(/\s+/)){
 const joined=row?row+" "+word:word;if(ctx.measureText(joined).width<=w){row=joined;continue}
 if(row)rows.push(row);row="";
 for(const char of word){if(row&&ctx.measureText(row+char).width>w){rows.push(row);row=""}row+=char}
 }rows.push(row)
 }
 rows.slice(0,Math.max(0,Math.floor(h/(size*1.25)))).forEach((s,i)=>ctx.fillText(s,x,y+i*size*1.25,w));
}
function drawObject(ctx,o){
 if(!o||!types.has(o.type))return;
 ctx.save();try{
 const {x,y,x2,y2,type,width}=o;ctx.globalAlpha*=C(F(o.opacity,1),.02,1);
 ctx.fillStyle=ctx.strokeStyle=col(o.color);ctx.lineWidth=width;ctx.lineCap=ctx.lineJoin="round";ctx.beginPath();
 if(paper.has(type)){
 const b=bounds(o);if(b.width<4||b.height<4)return;ctx.fillStyle=type==="sticky"?"#f4d777":type==="index"?"#f1eee6":o.flipped?"#d5edde":"#d8e6fa";ctx.fillRect(b.x,b.y,b.width,b.height);
 if(type==="sticky"){ctx.fillStyle="#d8b947";ctx.fillRect(b.x,b.y,b.width,Math.min(7,b.height))}
 if(type==="index"){ctx.strokeStyle="#bac7d4";ctx.lineWidth=1;for(let py=b.y+25;py<b.y+b.height-3;py+=18){ctx.moveTo(b.x,py);ctx.lineTo(b.x+b.width,py)}ctx.stroke()}
 if(type==="flash"){ctx.fillStyle="#33455b";ctx.font="700 10px system-ui,sans-serif";ctx.textBaseline="top";ctx.fillText(o.flipped?"ANSWER":"QUESTION",b.x+8,b.y+7,Math.max(1,b.width-16))}
 ctx.fillStyle="#1d2631";const inset=type==="flash"?25:10;write(ctx,type==="flash"&&o.flipped?o.answer:o.text,b.x+8,b.y+inset,Math.max(1,b.width-16),b.height-inset-5,15);return;
 }
 if(type==="text"){ctx.font=sz(o)+"px system-ui,sans-serif";ctx.textBaseline="top";(o.text||"").split("\n").forEach((s,i)=>ctx.fillText(s,x,y+i*sz(o)*1.25));return}
 if(type==="rect"){ctx.rect(Math.min(x,x2),Math.min(y,y2),Math.abs(x2-x),Math.abs(y2-y));ctx.stroke();return}
 if(type==="ellipse"){ctx.ellipse((x+x2)/2,(y+y2)/2,Math.max(.01,Math.abs(x2-x)/2),Math.max(.01,Math.abs(y2-y)/2),0,0,Math.PI*2);ctx.stroke();return}
 if(type==="line"){ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();return}
 const ps=o.points||[];if(!ps.length)return;
 const R=p=>width*(.29+.31*C(F(p.p,.5),0,1));
 if(ps.length>1){
 const L=[],Rt=[];
 for(let i=0;i<ps.length;i++){const a=ps[Math.max(0,i-1)],b=ps[Math.min(ps.length-1,i+1)],q=ps[i],n=Math.hypot(b.x-a.x,b.y-a.y)||1,u=(a.y-b.y)*R(q)/n,v=(b.x-a.x)*R(q)/n;L.push([q.x+u,q.y+v]);Rt.push([q.x-u,q.y-v])}
 const outline=L.concat(Rt.reverse());ctx.moveTo(...outline[0]);for(const q of outline.slice(1))ctx.lineTo(...q);ctx.closePath();
 }
 for(const q of ps.length===1?ps:[ps[0],ps.at(-1)]){ctx.moveTo(q.x+R(q),q.y);ctx.arc(q.x,q.y,R(q),0,2*Math.PI)}
 ctx.fill();
 }finally{ctx.restore()}
}
function distance(x,y,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,n=dx*dx+dy*dy,t=n?C(((x-a.x)*dx+(y-a.y)*dy)/n,0,1):0;
 return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);
}
function hitTest(objects,x,y,tolerance=5){
 const t=Math.max(0,F(tolerance,5));
 for(let i=objects.length-1;i>=0;i--){
 const o=objects[i],b=bounds(o),e=t+o.width*.61;
 if(x<b.x-t||y<b.y-t||x>b.x+b.width+t||y>b.y+b.height+t)continue;
 if(o.type==="text"||paper.has(o.type))return o;
 const a={x:o.x,y:o.y},d={x:o.x2,y:o.y2};
 if(o.type==="line"&&distance(x,y,a,d)<=e)return o;
 if(o.type==="rect"){const b={x:a.x,y:d.y},c={x:d.x,y:a.y};if([[a,b],[a,c],[b,d],[c,d]].some(([m,n])=>distance(x,y,m,n)<=e))return o}
 if(o.type==="ellipse"){const rx=Math.abs(d.x-a.x)/2,ry=Math.abs(d.y-a.y)/2,cx=(a.x+d.x)/2,cy=(a.y+d.y)/2,p=Math.atan2((y-cy)/(ry||1),(x-cx)/(rx||1));if(rx&&ry?Math.hypot(x-cx-rx*Math.cos(p),y-cy-ry*Math.sin(p))<=e:distance(x,y,a,d)<=e)return o}
 if(o.type==="stroke"&&o.points?.some((p,j)=>distance(x,y,p,o.points[Math.max(j-1,0)])<=e))return o;
 }
 return null;
}
function translate(o,dx,dy){dx=F(dx);dy=F(dy);return{...o,x:xy(F(o.x)+dx),y:xy(F(o.y)+dy),x2:xy(F(o.x2,F(o.x))+dx),y2:xy(F(o.y2,F(o.y))+dy),points:(o.points||[]).map(p=>({...p,x:xy(p.x+dx),y:xy(p.y+dy)}))}}
function drawGrid(ctx,camera,w,h,mode){
 if(!["dots","grid","lines"].includes(mode)||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return;
 let step=24*C(F(camera?.zoom,1),.08,12);while(step<12)step*=2;
 const x=(F(camera?.x)%step+step)%step,y=(F(camera?.y)%step+step)%step;
 ctx.save();try{
 ctx.strokeStyle="rgba(176,180,186,.17)";ctx.fillStyle="rgba(176,180,186,.24)";ctx.lineWidth=1;ctx.beginPath();
 if(mode==="dots"){for(let i=x;i<w;i+=step)for(let j=y;j<h;j+=step){ctx.moveTo(i+1,j);ctx.arc(i,j,1,0,2*Math.PI)}ctx.fill()}
 else{if(mode==="grid")for(let i=x;i<w;i+=step){ctx.moveTo(i,0);ctx.lineTo(i,h)}for(let j=y;j<h;j+=step){ctx.moveTo(0,j);ctx.lineTo(w,j)}ctx.stroke()}
 }finally{ctx.restore()}
}
return{drawObject,hitTest,translate,bounds,sanitizeBoards,drawGrid};
});
