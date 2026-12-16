'use strict';
const gradeEngine=(()=>{
 const UNRESOLVED=new Set(['zero','missing','upcoming','unposted']);
 const TYPES={graded:'Graded',zero:'Missing · counts as zero',missing:'Missing · not counted',upcoming:'Upcoming',unposted:'Submitted · not graded',excused:'Excused · never counted'};
 const num=(x,min,max)=>x!==''&&x!=null&&Number.isFinite(+x)&&+x>=min&&+x<=max;
 const between=(x,min,max)=>Math.max(min,Math.min(max,x));
 function calc(state){
  const weighted=state.mode==='weighted';
  const cats=weighted?state.categories:[{id:'all',weight:100}];
  const ids=new Set(cats.map(x=>x.id));
  const groups=new Map(cats.map(c=>[c.id,{...c,cn:0,cd:0,pn:0,pd:0,locked:0}]));
  let skipped=0;const todo=[];
  for(const [index,r] of state.rows.entries()){
   if(r.status==='excused')continue;
   const cat=weighted?r.category:'all';
   if(!ids.has(cat)||!num(r.points,0.01,100000)|| (r.status==='graded'&&!num(r.earned,0,200000))){skipped++;continue}
   const g=groups.get(cat),p=+r.points;g.pd+=p;
   if(r.status==='graded'){g.cn+=+r.earned;g.cd+=p;g.pn+=+r.earned;continue}
   if(!UNRESOLVED.has(r.status)){g.pd-=p;skipped++;continue}
   if(r.status==='zero')g.cd+=p;
   const override=num(r.score,0,100)?+r.score:null;
   const fixed=r.status==='unposted';
   if(fixed)g.locked+=p*(override??+state.assumption)/100;
   todo.push({...r,index,cat,p,override,fixed});
  }
  const cv=[...groups.values()].filter(g=>g.cd>0&&+g.weight>0), pv=[...groups.values()].filter(g=>g.pd>0&&+g.weight>0);
  const share=gs=>gs.reduce((n,g)=>n+Number(g.weight),0);
  const wc=share(cv),wp=share(pv);
  const current=wc?cv.reduce((a,g)=>a+g.cn/g.cd*+g.weight/wc*100,0):null;
  const valid=todo.filter(r=>pv.some(g=>g.id===r.cat));
  const impacts=valid.map(r=>({...r,impact:r.p/groups.get(r.cat).pd*+groups.get(r.cat).weight/wp*100}));
  const actionable=impacts.filter(r=>!r.fixed);
  const submitted=impacts.filter(r=>r.fixed);
  const baseline=wp?pv.reduce((a,g)=>a+g.pn/g.pd*+g.weight/wp*100,0):null;
  const score=r=>(r.override??+state.assumption);
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  const projected=baseline===null?null:baseline+sum(impacts.map(r=>r.impact*score(r)/100));
  const afterSubmitted=baseline===null?null:baseline+sum(submitted.map(r=>r.impact*score(r)/100));
  const gain=sum(actionable.map(r=>r.impact)), target=+state.target;
  const required=afterSubmitted===null||!actionable.length?null:Math.max(0,(target-afterSubmitted)/gain*100);
  const max=afterSubmitted===null?null:afterSubmitted+gain;
  const ranked=actionable.map(r=>({...r,boost:r.impact*score(r)/100})).sort((a,b)=>b.boost-a.boost||a.index-b.index);
  let n=0, at=afterSubmitted;
  if(at!==null)for(const r of ranked){if(at+1e-8>=target)break;at+=r.boost;n++}
  const minimum=at===null||at+1e-8<target?null:n;
  return {current,projected,max,required,minimum,ranked,submitted:submitted.length,skipped,
   counts:Object.fromEntries(Object.keys(TYPES).map(t=>[t,state.rows.filter(r=>r.status===t).length])),
   active:pv.map(g=>g.id), currentActive:cv.map(g=>g.id), totalWeight:share(cats), projectedWeight:wp};
 }
 function parsedCSV(input){
  if(typeof input!=='string'||input.length>90000)throw Error('Use a CSV or TSV under 90,000 characters.');
  const source=input.replace(/^\uFEFF/,'').trim();
  const d=source.split(/\r?\n/,1)[0].includes('\t')?'\t':',';
  const rows=[];let row=[],str='',q=false,closed=false;
  const push=()=>{row.push(str.trim());str='';closed=false};
  const line=()=>{push();if(row.some(Boolean))rows.push(row);row=[]};
  for(let i=0;i<source.length;i++){
   const c=source[i];
   if(q){if(c==='"'){if(source[i+1]==='"'){str+='"';i++}else{q=false;closed=true}}else str+=c;continue}
   if(c===d){push();continue}
   if(c==='\n'||c==='\r'){if(c==='\r'&&source[i+1]==='\n')i++;line();continue}
   if(c==='"'&&!str.trim()&&!closed){q=true;continue}
   if(closed){if(!/\s/.test(c))throw Error('Unexpected text after a quoted cell.');continue}
   if(c==='"')throw Error('Put quotes around a full field, or double the quote inside a quoted field.');
   str+=c;
  }
  if(q)throw Error('One CSV field has an unclosed quote.');
  line();
  if(rows.length<2||rows.length>301)throw Error('Include a header and 1–300 assignment rows.');
  const header=rows.shift().map(v=>v.toLowerCase().replace(/[^a-z]/g,''));
  const seek=(...aliases)=>header.findIndex(x=>aliases.includes(x));
  const ix={name:seek('assignment','title','name','assignmentname'),earned:seek('earned','score','pointsearned'),points:seek('possible','pointspossible','maxpoints','totalpoints'),status:seek('status'),category:seek('category','group','assignmentcategory')};
  if(ix.name<0||ix.points<0)throw Error('Include Assignment and Possible column headers. See the example above.');
  const map={graded:'graded',scored:'graded',missing:'missing',missingnotcounted:'missing',missingzero:'zero',missingcountsaszero:'zero',zero:'zero',upcoming:'upcoming',notposted:'upcoming',unposted:'unposted',ungraded:'unposted',submitted:'unposted',submittednotgraded:'unposted',excused:'excused',exempt:'excused'};
  return rows.map((r,i)=>{
   if(r.length!==header.length)throw Error('Row '+(i+2)+' has the wrong number of columns.');
   const get=k=>r[ix[k]]||'';
   const name=get('name'),earned=get('earned'),points=get('points'),raw=get('status').toLowerCase().replace(/[^a-z]/g,'');
   const status=raw?(Object.hasOwn(map,raw)?map[raw]:null):earned!==''?'graded':'upcoming';
   if(!name||!status|| (status!=='excused'&&!num(points,0.01,100000))||(status==='graded'&&!num(earned,0,200000)))
    throw Error('Check row '+(i+2)+': assignment name, points, score or status is invalid.');
   return {name:name.slice(0,100),earned:status==='graded'?+earned:'',points:points?+points:'',status,catName:get('category').slice(0,40),score:''};
  });
 }
 return {TYPES,calc,parsedCSV,num,between};
})();
if(typeof module!=='undefined')module.exports=gradeEngine;
