'use strict';
(() => {
const $=id=>document.getElementById('fn-'+id), key='fieldnote-focus-recall-v1';
const form=$('recall-form'), reviewRoot=document.getElementById('focus-reviews');
if(!form&&!reviewRoot)return;
const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const tomorrow=()=>{const d=new Date();d.setDate(d.getDate()+1);return day(d)};
const read=()=>{try{const a=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x.id==='string'&&typeof x.q==='string'&&typeof x.a==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.due)).slice(0,30):[]}catch{return []}};
const put=a=>{try{localStorage.setItem(key,JSON.stringify(a));return true}catch{return false}};
const dateLabel=s=>new Date(s+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'});
if(form)form.addEventListener('submit',e=>{
 e.preventDefault();const q=$('recall-cue').value.trim(),a=$('recall-answer').value.trim(),status=$('recall-status'),rows=read();
 if(!q||!a){status.textContent='Write a question and its checked answer first.';return}
 if(rows.some(x=>x.q.toLocaleLowerCase()===q.toLocaleLowerCase())){status.textContent='That question is already saved. Use a different question or review the saved prompt.';return}
 if(rows.length>=30){status.textContent='You have 30 prompts. Finish a saved prompt before adding another.';return}
 const id=crypto.randomUUID(),due=tomorrow();
 if(!put([...rows,{id,q,a,due}])){status.textContent='Could not save here. Copy your question and answer before leaving.';return}
 form.reset();status.textContent='Saved for '+dateLabel(due)+'. It will show under Today. No notification will be sent.';
});
if(!reviewRoot)return;
const note=$('review-status'), button=$('review-open'), card=$('review-card'), undoEl=$('review-undo');
let current=null,undo=null;
function render(){
 const rows=read().sort((a,b)=>a.due.localeCompare(b.due));const due=rows.filter(x=>x.due<=day());
 $('review-summary').textContent=due.length?due.length+' '+(due.length===1?'prompt is':'prompts are')+' ready to review.':rows.length?'Next recall: '+dateLabel(rows[0].due)+'. You can review early if you want.':'Prompts you save after a focus session will appear here.';
 button.hidden=!rows.length||Boolean(current);button.textContent=due.length?'Practice one prompt':'Practice early';
 undoEl.hidden=!undo||Boolean(current);
}
function close(){current=null;card.hidden=true;render()}
button.onclick=()=>{
 const rows=read().sort((a,b)=>a.due.localeCompare(b.due));current=rows[0]??null;if(!current){render();return}
 note.textContent='Answer from memory before you reveal the checked version.';
 $('review-cue').textContent=current.q;$('review-answer').textContent=current.a;$('review-answer').hidden=true;
 $('review-reveal').hidden=false;$('review-done').hidden=$('review-later').hidden=true;
 card.hidden=false;render();$('review-reveal').focus();
};
$('review-reveal').onclick=()=>{
 $('review-answer').hidden=false;$('review-reveal').hidden=true;$('review-done').hidden=$('review-later').hidden=false;
 note.textContent='Compare this with what you remembered.';$('review-done').focus();
};
$('review-close').onclick=()=>{note.textContent='';close();button.focus()};
function finish(later){
 if(!current)return;const rows=read(),old=rows.find(x=>x.id===current.id);
 if(!old){close();note.textContent='This prompt was changed in another tab.';return}
 const updated=later?rows.map(x=>x.id===old.id?{...x,due:tomorrow()}:x):rows.filter(x=>x.id!==old.id);
 if(!put(updated)){note.textContent='Could not update this prompt.';return}
 undo=old;close();note.textContent=later?'Moved to tomorrow.':'Prompt complete. You can stop here.';undoEl.focus();
}
$('review-done').onclick=()=>finish(false);$('review-later').onclick=()=>finish(true);
undoEl.onclick=()=>{
 if(!undo)return;const rows=read(),at=rows.findIndex(x=>x.id===undo.id);
 if(at<0&&rows.length>=30){note.textContent='No room to restore this prompt.';return}
 if(at<0)rows.push(undo);else rows[at]=undo;
 if(!put(rows)){note.textContent='Could not restore this prompt.';return}
 undo=null;note.textContent='Prompt restored.';render();button.focus();
};
window.addEventListener('pageshow',render);window.addEventListener('storage',e=>{if(e.key===key)render()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});render();
})();
