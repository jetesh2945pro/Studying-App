'use strict';
(() => {
const EXAMPLE='Chapter quiz 17/20\nLab report missing /25\nMake-up worksheet missing zero /10\nUnit test upcoming /40';
const score='(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?|\\.\\d+';
const ph='missing\\s+(?:counts\\s+as\\s+)?zero|counts\\s+as\\s+zero|missing|upcoming|submitted(?:\\s+not\\s+graded)?|ungraded|excused|exempt|not\\s+graded|graded';
const pts=new RegExp('(?:^|\\s)('+score+')?\\s*/\\s*('+score+')(?:\\s*(?:points?|pts?))?(?:\\s*\\(?\\d+(?:\\.\\d+)?%\\)?)?$','i');
const statusLast=new RegExp('(?:^|\\s|\\()('+ph+')\\)?$','i');
const map={
 'missing zero':'Missing zero','missing counts as zero':'Missing zero','counts as zero':'Missing zero',
 missing:'Missing',upcoming:'Upcoming',submitted:'Submitted','submitted not graded':'Submitted',
 ungraded:'Submitted','not graded':'Submitted',excused:'Excused',exempt:'Excused',graded:'Graded'
};
const header=/^(?:(?:assignment(?:s| name)?|score|points|points possible|points earned|grade|status|category)(?:[\t ,]+|$))+$/i;
function toNumber(s){return s==null?null:Number(s.replace(/,/g,''))}
function extractStatus(s){
 const match=s.match(statusLast);
 if(!match)return [null,s];
 const val=map[match[1].toLowerCase().replace(/\s+/g,' ')];
 return [val,s.slice(0,match.index).trim().replace(/[\s:–—-]+$/,'')];
}
function normalize(s){return s.trim().replace(/[\u00A0\u2007\u202F]/g,' ').replace(/^[•●▪]\s*/,'').trim()}
function parseLine(source){
 let s=normalize(source),category='';
 const sep=s.lastIndexOf(' | ');
 if(sep>=0){category=s.slice(sep+3).trim();s=s.slice(0,sep).trim();if(!category||category.length>40)throw Error('Keep category names between 1 and 40 characters.')}
 // Grade portals often put the score/status in separate selected cells.
 s=s.replace(/[\t ]+/g,' ');
 let [after,without]=extractStatus(s);
 // Support "—/25", "– /25" and "-- /25" without inferring that it counts as zero.
 without=without.replace(/(?:^|\s)[—–-]{1,2}\s*(?=\/)/,' ');
 const m=without.match(pts);
 const possible=toNumber(m?.[2]),earned=toNumber(m?.[1]);
 let pre=null,name=without;
 if(m){name=without.slice(0,m.index).trim();if(after!=='Graded')[pre,name]=extractStatus(name);}
 name=name.replace(/(?:\s+[—–-]\s*|:\s*)$/,'').trim();
 const status=after||pre||(earned!==null?'Graded':'Upcoming');
 if(after&&pre&&after!==pre)throw Error('Two different statuses are shown.');
 if(!name||name.length>100)throw Error('Use an assignment name between 1 and 100 characters.');
 if(status!=='Excused'&&(!Number.isFinite(possible)||possible<.01||possible>100000))throw Error('Add a valid number of possible points, like /25.');
 if(status==='Excused'&&possible!==null&&(!Number.isFinite(possible)||possible<.01||possible>100000))throw Error('Check the possible points.');
 if(status==='Graded'&&(!Number.isFinite(earned)||earned<0||earned>200000))throw Error('A graded assignment needs an earned score, like 17/20.');
 if(status!=='Graded'&&earned!==null&&!(earned===0&&status==='Missing zero'))throw Error('A score and an ungraded status conflict. Use one or the other.');
 return {name,earned:status==='Graded'?earned:'',possible:possible??'',status,category};
}
const compactLine=row=>row.name+' '+(row.status==='Graded'?row.earned+'/'+row.possible:row.status.toLowerCase()+(row.possible!==''?' /'+row.possible:''))+(row.category?' | '+row.category:'');
const quoted=s=>'"'+String(s).replace(/"/g,'""')+'"';
const csv=rows=>'Assignment,Earned,Possible,Status,Category\n'+rows.map(r=>[r.name,r.earned,r.possible,r.status,r.category].map(quoted).join(',')).join('\n');
const looksScoreOnly=s=>new RegExp('^(?:(?:'+ph+')\\s*)?(?:(?:'+score+')|[-—–]{1,2})?\\s*/\\s*(?:'+score+')(?:\\s+(?:'+ph+'))?$','i').test(s);
function parse(raw){
 const rows=[],errors=[];
 if(typeof raw!=='string'||raw.length>45000)return {rows,errors:[{line:0,text:'',issue:'Paste up to 45,000 characters at a time.'}]};
 const lines=raw.split(/\r\n|\r|\n/).map((s,i)=>({s:normalize(s),line:i+1})).filter(x=>x.s&&!header.test(x.s));
 for(let i=0;i<lines.length;i++){
  let {s,line}=lines[i];
  if(!s.includes('/')&&!/\b(?:excused|exempt)$/i.test(s)&&i+1<lines.length&&looksScoreOnly(lines[i+1].s))s+=' '+lines[++i].s;
  try{rows.push(parseLine(s))}catch(e){errors.push({line,text:s.slice(0,100),issue:e.message})}
 }
 if(rows.length>300)errors.push({line:0,text:'',issue:'This gradebook can hold at most 300 assignments.'});
 return {rows,errors};
}
if(typeof module==='object'&&module.exports){module.exports={parse,parseLine,csv,compactLine,EXAMPLE};return;}
const by=id=>document.getElementById('gl-'+id),area=by('plain');if(!area)return;
const preview=by('plain-preview'),status=by('plain-status'), summary=by('plain-summary'), display=by('plain-rows'),issues=by('plain-issues'),add=by('plain-add'),clean=by('plain-clean');
const li=(list,text)=>{const el=document.createElement('li');el.textContent=text;list.append(el)};
let checked=null;
function hide(){checked=null;preview.hidden=true;status.textContent=''}
function review(){
 const p=parse(area.value);checked={...p,raw:area.value};
 preview.hidden=false;display.replaceChildren();issues.replaceChildren();
 const descriptions={'Missing':'Missing, not counted yet','Missing zero':'Missing, already counts as zero','Upcoming':'Upcoming','Submitted':'Submitted, not graded','Excused':'Excused','Graded':'Graded'};
 const counts=new Map();
 for(const row of p.rows){counts.set(row.status,(counts.get(row.status)||0)+1)}
 const entries=[...counts].map(([k,n])=>n+' '+k.toLowerCase()).join(' · ');
 summary.textContent=p.rows.length?p.rows.length+' ready to review'+(entries?': '+entries+'.':'.'):'No assignments recognized yet.';
 for(const row of p.rows.slice(0,300)){
  const points=row.status==='Graded'?row.earned+'/'+row.possible:row.possible!==''?row.possible+' pts':'';
  li(display,[row.name,points,descriptions[row.status],row.category].filter(Boolean).join(' · '));
 }
 for(const err of p.errors.slice(0,10))li(issues,(err.line?'Line '+err.line+' (“'+err.text+'”): ':'')+err.issue);
 if(p.errors.length>10)li(issues,'Plus '+(p.errors.length-10)+' more lines to check.');
 const duplicates=new Set(),existing=new Set();
 for(const node of by('rows').querySelectorAll('[data-grade-row] label:first-child input'))existing.add(node.value.trim().toLowerCase());
 for(const row of p.rows){const k=row.name.trim().toLowerCase();if(existing.has(k))duplicates.add(row.name);existing.add(k);}
 if(duplicates.size)li(issues,'Check for duplicate assignment names before adding: '+[...duplicates].slice(0,4).join(', ')+'. Importing appends new rows.');
 status.textContent=p.errors.length?'Check the lines below before importing.':p.rows.length?'Preview ready. Existing assignments will stay as they are.':'Paste one or more assignments to get started.';
 clean.hidden=!(p.errors.length&&p.rows.length&&p.rows.length<=300);
 add.textContent='Add '+(p.rows.length||'')+(p.rows.length===1?' assignment':' assignments');
 add.disabled=!p.rows.length||!!p.errors.length;
}
area.addEventListener('input',hide);
by('plain-review').addEventListener('click',review);
by('plain-example').addEventListener('click',()=>{
 if(area.value.trim()&&area.value!==EXAMPLE){status.textContent='Your pasted text is still here. Clear the box first if you want the sample.';return;}
 area.value=EXAMPLE;review();area.focus();
});
clean.addEventListener('click',()=>{
 if(!checked||area.value!==checked.raw)return;
 area.value=checked.rows.map(compactLine).join('\n');review();
});
add.addEventListener('click',()=>{
 if(!checked||checked.raw!==area.value||checked.errors.length||!checked.rows.length)return;
 const importButton=by('import'),csvBox=by('csv'),notice=by('notice'),rowWrap=by('rows');
 if(!importButton||!csvBox||!notice||!rowWrap){status.textContent='The gradebook importer is unavailable.';return}
 const original=csvBox.value,before=rowWrap.querySelectorAll('[data-grade-row]').length,n=checked.rows.length;
 csvBox.value=csv(checked.rows);try{importButton.click()}finally{csvBox.value=original;}
 const after=rowWrap.querySelectorAll('[data-grade-row]').length;
 if(after-before!==n){status.textContent=notice.textContent||'Could not add these rows. Existing assignments are still here.';return;}
 area.value='';hide();status.textContent=n+' '+(n===1?'assignment added':'assignments added')+'. Check the grade forecast below.';by('plain-review').focus();
});
})();
