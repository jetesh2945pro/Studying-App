'use strict';
(() => {
const root=document.querySelector('#grade-lab');if(!root)return;
const $=id=>document.getElementById('gl-'+id), {calc,TYPES,parsedCSV,num,between}=gradeEngine;
const key='aster-grade-lab-v1', max=300;
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const defaults=()=>({course:'',mode:'points',target:90,assumption:90,categories:[{id:'general',name:'Assignments',weight:100}],rows:[]});
function restore(){
 try{
  const s=JSON.parse(localStorage.getItem(key));if(!s||!Array.isArray(s.rows)||!Array.isArray(s.categories)||!s.categories.length)return defaults();
  return {...defaults(),...s,rows:s.rows.slice(0,max),categories:s.categories.slice(0,12),target:num(s.target,0,100)?+s.target:90,assumption:num(s.assumption,0,100)?+s.assumption:90};
 }catch{return defaults()}
}
let state=restore();
const say=text=>{$('notice').textContent=text};
function keep(){try{localStorage.setItem(key,JSON.stringify(state));return true}catch{say('Could not save this gradebook in this browser.');return false}}
const el=(tag,text,cls)=>{const a=document.createElement(tag);if(text!=null)a.textContent=text;if(cls)a.className=cls;return a};
const opt=(key,label)=>Object.assign(el('option',label),{value:key});
function label(text,field){const l=el('label',text);l.append(field);return l}
function textField(val,max=100){return Object.assign(el('input'),{type:'text',value:val??'',maxLength:max})}
function amount(val,max=100000,placeholder=''){return Object.assign(el('input'),{type:'number',step:'any',min:'0',max:String(max),placeholder,value:val??''})}
function select(items,value){const s=el('select');for(const [k,text] of items)s.append(opt(k,text));s.value=value;return s}
function button(text,fn){const b=el('button',text);b.type='button';b.onclick=fn;return b}
function editable(field,fn){field.oninput=()=>{fn(field.value);keep();live()};return field}
function makeRow(values={}){return {id:id(),name:'',earned:'',points:'',status:'upcoming',score:'',category:state.categories[0].id,...values}}
function renderRows(){
 const sc=$('rows');sc.replaceChildren();
 if(!state.rows.length){sc.append(el('p','No assignments yet. Add a row, paste a list, or try the example.'));return}
 for(const [i,r] of state.rows.entries()){
  const row=el('div',null,'gl-row sh-form');row.dataset.gradeRow=r.id;row.dataset.weighted=state.mode==='weighted';
  const name=editable(textField(r.name),v=>{r.name=v});name.placeholder='Assignment '+(i+1);
  const status=select(Object.entries(TYPES),r.status), earned=editable(amount(r.earned,200000),v=>{r.earned=v});
  const points=editable(amount(r.points),v=>{r.points=v}), score=editable(amount(r.score,100,'Default'),v=>{r.score=v});
  const sync=()=>{earned.disabled=r.status!=='graded';points.disabled=r.status==='excused';score.disabled=['graded','excused'].includes(r.status)};
  sync();status.onchange=()=>{r.status=status.value;sync();keep();live()};
  row.append(label('Assignment',name),label('Status',status),label('Earned pts',earned),label('Possible pts',points),label('Forecast %',score));
  if(state.mode==='weighted'){const category=select(state.categories.map(c=>[c.id,c.name||'Unnamed']),r.category);category.onchange=()=>{r.category=category.value;keep();live()};row.append(label('Category',category))}
  const remove=button('Remove',()=>{state.rows=state.rows.filter(x=>x.id!==r.id);keep();renderRows();live();say('Assignment removed.');$('add').focus()});
  remove.setAttribute('aria-label','Remove assignment '+(i+1));row.append(remove);sc.append(row);
 }
}
function renderCats(){
 const out=$('categories');out.replaceChildren();
 for(const c of state.categories){
  const item=el('div',null,'gl-cat sh-form'),name=textField(c.name,40),weight=amount(c.weight,100);
  name.onchange=()=>{c.name=name.value.trim();keep();renderRows();live()};
  editable(weight,v=>{c.weight=num(v,0,100)?+v:0});
  const remove=button('Remove',()=>{
   if(state.categories.length===1){say('Keep at least one category.');return}
   if(state.rows.some(x=>x.category===c.id)){say('Move the assignments out of this category before removing it.');return}
   state.categories=state.categories.filter(x=>x.id!==c.id);keep();renderCats();renderRows();live()
  });
  item.append(label('Category name',name),label('Weight (%)',weight),remove);out.append(item);
 }
}
const pct=x=>x===null?'—':x.toLocaleString(undefined,{maximumFractionDigits:2})+'%';
const roundUp=x=>Math.ceil((x-1e-9)*100)/100;
function live(){
 const c=calc(state), n=c.counts;
 $('current').textContent=pct(c.current);$('projected').textContent=pct(c.projected);
 $('needed').textContent=c.required===null?'—':c.required>100+1e-8?'Over 100%':pct(roundUp(c.required));
 $('min').textContent=c.minimum===null?'—':c.minimum+' of '+c.ranked.length;
 const todo=n.zero+n.missing+n.upcoming;
 const parts=state.rows.length?[n.graded+' graded', (n.zero+n.missing)+' missing ('+n.zero+' already count as zero)', n.upcoming+' upcoming', n.unposted+' submitted, not graded', n.excused+' excused']:[];
 if(todo&&c.ranked.length<todo)parts.push('Some work is excluded because points or category weights are missing.');
 if(c.skipped)parts.push(c.skipped+' row(s) need valid points or an earned score.');
 if(c.max!==null&&c.ranked.length)parts.push('Best case on work you can do: '+pct(c.max)+'.');
 if(c.minimum===null&&c.projected!==null&&c.ranked.length)parts.push('Target not reachable at these forecast scores.');
 $('summary').textContent=parts.length?parts.join(' · '):'Add your first assignment to get a forecast.';
 const note=state.mode==='weighted'?(c.totalWeight!==100?'Weights total '+c.totalWeight+'%, not 100%. Check your portal settings. ':'')+(c.projectedWeight<c.totalWeight?'Categories with no valid listed points are excluded from the projection.':''):'';
 $('weight-note').textContent=note;
 const list=$('priority');list.replaceChildren();
 if(!c.ranked.length){list.append(el('li','No missing or upcoming assignments with valid points to prioritize.'));return}
 for(const r of c.ranked.slice(0,12))list.append(el('li',(r.name.trim()||'Assignment '+(r.index+1))+' · up to '+pct(r.boost).slice(0,-1)+' percentage points at its forecast score.'));
}
$('course').value=state.course;$('mode').value=state.mode;$('target').value=state.target;$('assumption').value=state.assumption;
$('weights').hidden=state.mode!=='weighted';
$('course').oninput=()=>{state.course=$('course').value;keep()};
$('mode').onchange=()=>{state.mode=$('mode').value;$('weights').hidden=state.mode!=='weighted';keep();renderRows();live()};
for(const k of ['target','assumption'])$(k).oninput=()=>{if(!num($(k).value,0,100))return;state[k]=+$(k).value;keep();live()};
$('add-cat').onclick=()=>{
 if(state.categories.length>=12){say('This gradebook has 12 categories.');return}
 state.categories.push({id:id(),name:'Category '+(state.categories.length+1),weight:0});keep();renderCats();renderRows();live();
};
$('add').onclick=()=>{
 if(state.rows.length>=max){say('This gradebook has reached 300 assignments.');return}
 state.rows.push(makeRow());keep();renderRows();live();$('rows').lastElementChild?.querySelector('input')?.focus();
};
$('example').onclick=()=>{
 if(state.rows.length){say('The example won’t replace your existing assignments.');return}
 state.mode='points';state.target=90;state.assumption=90;
 $('mode').value='points';$('weights').hidden=true;$('target').value=$('assumption').value='90';
 state.rows=[makeRow({name:'Current graded work',points:100,earned:87,status:'graded'}),makeRow({name:'Make-up quiz',points:20,status:'zero'}),makeRow({name:'Unit exam',points:30,status:'upcoming'})];
 keep();renderRows();live();say('Example loaded. Edit or remove any row to run your own scenario.');
};
$('import').onclick=()=>{
 try{
  const rows=parsedCSV($('csv').value);
  if(rows.length+state.rows.length>max)throw Error('This would take the gradebook over 300 assignments.');
  const cats=[...state.categories];
  const same=(a,b)=>a.toLocaleLowerCase()===b.toLocaleLowerCase();
  const catFor=name=>{
   if(!name)return cats[0].id;
   const own=cats.find(c=>same(c.name,name));if(own)return own.id;
   if(cats.length>=12)throw Error('The imported data would create more than 12 categories.');
   const c={id:id(),name,weight:0};cats.push(c);return c.id;
  };
  const imported=rows.map(({catName,...row})=>makeRow({...row,category:catFor(catName)}));
  state.categories=cats;state.rows.push(...imported);const saved=keep();renderCats();renderRows();live();$('csv').value='';
  say('Imported '+imported.length+' assignment(s).'+(state.mode==='weighted'?' Check category weights before using the forecast.':'')+(saved?'':' Saved for this visit only.'));
 }catch(e){say(e.message)}
};
renderCats();renderRows();live();
})();
