'use strict';
(()=>{
const $=id=>document.getElementById('strategy-'+id), key='fieldnote-study-skills-v1';
let saved={};try{const raw=JSON.parse(localStorage.getItem(key));if(raw&&typeof raw==='object'&&!Array.isArray(raw))saved=raw}catch{}
function put(record,value){try{const next={...saved,[record]:value};localStorage.setItem(key,JSON.stringify(next));saved=next;return true}catch{return false}}
if($('calibration')){
 const prediction=$('prediction'),actual=$('actual'),feedback=$('calibration-status');
 const render=()=>{
  if(!saved.calibration)return;
  const p=saved.calibration.p,a=saved.calibration.a;
  prediction.value=p;if(a===null){actual.value='';feedback.textContent='Prediction saved. Do the practice first, then return to enter your score.';return}
  actual.value=a;const d=a-p;feedback.textContent=d===0?'Your prediction matched your score. Review the items you missed.':d>0?'You scored '+d+' percentage points higher than predicted. Check which ideas you knew better than expected.':'You scored '+(-d)+' percentage points lower than predicted. Revisit one miss and try a fresh question.';
 };
 $('calibration').onsubmit=e=>{e.preventDefault();const p=prediction.valueAsNumber,a=actual.value===''?null:actual.valueAsNumber;if(!Number.isFinite(p)||(a!==null&&!Number.isFinite(a)))return;if(put('calibration',{p,a}))render();else feedback.textContent='This browser could not save the result.'};render();
 const contrast=saved.contrast||{}, fields=['first','second','clue'];
 for(const field of fields)if(typeof contrast[field]==='string')$(field).value=contrast[field];
 $('contrast').onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(fields.map(k=>[k,$(k).value.trim()]));
 if(fields.some(k=>!data[k])){$('contrast-status').textContent='Fill in each field before saving.';return}
 if(data.first.toLowerCase()===data.second.toLowerCase()){$('contrast-status').textContent='Choose two different ideas.';return}
 $('contrast-status').textContent=put('contrast',data)?'Clue saved. Try recalling it tomorrow without looking.':'This browser could not save the clue.';};
}
if('IntersectionObserver'in window){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const view=new IntersectionObserver(entries=>{for(const entry of entries){const target=entry.target;target.classList.toggle('fn-edition-turn',entry.isIntersecting&&!reduce.matches)}},{threshold:.5});
 document.querySelectorAll('[data-edition-flap]').forEach(n=>view.observe(n));
}
})();
