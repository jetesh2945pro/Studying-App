'use strict';
(() => {
const $=id=>document.getElementById('ep-'+id);
if(!$('worked'))return;
const sets={
 linear:[
  {q:'Solve: 3x + 6 = 21',s:['Subtract 6 from both sides: 3x = 15.','Divide both sides by 3: x = 5.'],a:5},
  {q:'Solve: 4x + 8 = 32',s:['Subtract 8 from both sides: 4x = 24.','Divide both sides by 4: x = 6.'],a:6},
  {q:'Solve: 5x + 10 = 45',s:['Subtract 10 from both sides: 5x = 35.','Divide both sides by 5: x = 7.'],a:7}
 ],
 percent:[
  {q:'What is the sale price of an $80 jacket at 25% off?',s:['25% of $80 is 0.25 × 80 = $20.','Subtract the discount: $80 − $20 = $60.'],a:60},
  {q:'What is the sale price of a $50 bag at 20% off?',s:['20% of $50 is 0.20 × 50 = $10.','Subtract the discount: $50 − $10 = $40.'],a:40},
  {q:'What is the sale price of a $120 item at 15% off?',s:['15% of $120 is 0.15 × 120 = $18.','Subtract the discount: $120 − $18 = $102.'],a:102}
 ]
};
let stage=0, solved=false, revealed=false;
const worked=()=>$('worked-kind').value==='percent'?sets.percent:sets.linear;
function draw(){
 const data=worked()[stage], list=$('worked-steps');
 $('worked-progress').textContent=['1 / 3 · Follow the full example','2 / 3 · Finish the missing step','3 / 3 · Try it on your own'][stage];
 $('worked-problem').textContent=data.q;
 list.replaceChildren();
 for(const s of revealed||stage===0?data.s:stage===1?data.s.slice(0,1):[]){const li=document.createElement('li');li.textContent=s;list.append(li)}
 $('worked-form').hidden=stage===0;
 $('worked-next').textContent=stage===0?'Try with one step missing':stage===1?'Next: solve on your own':'Start this skill again';
 $('worked-next').disabled=stage>0&&!solved&&!revealed;
 $('worked-hint').hidden=stage===0||revealed;
}
function reset(next){
 stage=next;solved=false;revealed=false;$('worked-answer').value='';$('worked-status').textContent='';draw();
 if(stage>0)$('worked-answer').focus();
}
$('worked-kind').onchange=()=>reset(0);
$('worked-next').onclick=()=>reset((stage+1)%3);
$('worked-hint').onclick=()=>{revealed=true;draw();$('worked-status').textContent='Solution shown. Try the next problem before looking.'};
$('worked-form').onsubmit=e=>{
 e.preventDefault();const q=worked()[stage];
 if(Math.abs(+$('worked-answer').value-q.a)<0.000001){solved=true;revealed=true;draw();$('worked-status').textContent='Correct. Compare your steps with the solution.'}
 else $('worked-status').textContent='Not quite. Try again or show the solution.';
};
draw();
const key='aster-exam-debrief-v1', ideas={
 knowledge:['Concept gaps','Write two questions from the missed topic and answer them with your notes closed.'],
 method:['Method selection','Mix two similar problem types. Before solving, name the clue that tells you which method to use.'],
 reading:['Reading details','Underline the instruction or unit on each practice problem before answering.'],
 time:['Pacing','Do a short timed set and flag a stuck question to return to instead of spending the whole session on it.']
};
function show(record){
 const item=document.createElement('p');
 const bottleneck=record.entries.filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1])[0];
 const total=record.entries.reduce((a,b)=>a+b[1],0);
 item.textContent=bottleneck?record.name+': '+total+' points lost across the categories you entered. Start with '+ideas[bottleneck[0]][0].toLowerCase()+' ('+bottleneck[1]+' points). '+ideas[bottleneck[0]][1]:record.name+': No points lost in the categories you entered. Write down what worked so you can repeat it.';
 $('debrief-output').replaceChildren(item);
}
try{const old=JSON.parse(localStorage.getItem(key));if(old&&Array.isArray(old.entries))show(old)}catch{}
$('debrief-form').onsubmit=e=>{
 e.preventDefault();
 const name=$('d-name').value.trim(), entries=Object.keys(ideas).map(k=>[k,+$('d-'+k).value]);if(!name)return;
 const record={name,entries};show(record);
 try{localStorage.setItem(key,JSON.stringify(record));$('debrief-status').textContent='Debrief saved in this browser.'}
 catch{$('debrief-status').textContent='Debrief available for this visit only.'}
};
})();
