'use strict';
(function(){
 function choose(recall,sprint,flash,now=new Date()){
  const day=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  const due=values=>Object.values(values||{}).filter(x=>Number.isFinite(x?.at)&&x.at<=+now).length;
  const count=(Array.isArray(recall)?recall:[]).filter(x=>x&&typeof x.q==='string'&&typeof x.a==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.due)&&x.due<=day).length;
  if(count)return {kind:'recall',count,href:'study.html#focus-reviews'};
  const quizzes=due(sprint);if(quizzes)return {kind:'sprint',count:quizzes,href:'study.html#study-sprint'};
  const cards=Object.entries(flash||{}).filter(([id,x])=>!/^mod1-psyc:seed(?:[0-9]|10|11)$/.test(id)&&Number.isFinite(x?.at)&&x.at<=+now).length;if(cards)return {kind:'cards',count:cards,href:'study.html#study-drills'};
  return null;
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={choose};return}
 const link=document.getElementById('fn-today-shortcut'), sub=document.getElementById('fn-today-subtitle');
 if(!link||!sub)return;
 const keys=['fieldnote-focus-recall-v1','aster-srs-v1'];
 function read(key){try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}}
 function refresh(){
  const next=choose(read(keys[0]),null,read(keys[1]));
  link.href=next?.href||'study.html#study-today';
  link.toggleAttribute('data-due',Boolean(next));
  const title=document.getElementById('fn-today-title');if(title)title.textContent=next?'Review':'Today';
  if(!next)sub.textContent='See what’s due';
  else {
   const noun={recall:'recall prompt',sprint:'sprint question',cards:'flashcard'}[next.kind];
   sub.textContent=next.count+' '+noun+(next.count===1?'':'s')+' due';
  }
 }
 addEventListener('pageshow',refresh);addEventListener('storage',e=>{if(keys.includes(e.key))refresh()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});refresh();
})();
