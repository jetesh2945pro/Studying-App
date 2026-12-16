'use strict';
(() => {
const root=document.getElementById('study-methods');
if(!root)return;
const nav=root.querySelector('#sm-method-nav'), body=root.querySelector('#sm-method-body'), announce=root.querySelector('#sm-status'), progress=root.querySelector('#sm-progress');
const K='aster-study-methods-v1';
const create=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const btn=(title,f,kind='secondary')=>{const b=create('button',title,'sm-'+kind);b.type='button';b.addEventListener('click',f);return b};
const methods={
 plan:{name:'If–then plan',desc:'Pick an observable trigger for a small study action. Give yourself a fallback instead of dropping the plan on a busy day.',verb:'Build my plan',fields:[
  ['goal','What will you have done at the end?','Finish and explain three review questions'],
  ['trigger','When and where will you start?','After dinner, at my desk'],
  ['action','What is the first five-minute action?','Open the worksheet and try question 1'],
  ['fallback','If that time gets interrupted, what will you do instead?','Try question 1 as soon as I get home tomorrow']
 ],example:'After dinner at my desk, I’ll open the worksheet and try question 1. If dinner runs late, I’ll do it when I get home tomorrow. Done means three answers I can explain without the key.',source:['Gollwitzer: Implementation intentions','https://doi.org/10.1037/0003-066x.54.7.493'],reason:'If–then plans link a cue to an action; they make a specific start easier to recognize than a vague intention.'},
 example:{name:'Concrete example',desc:'Connect a rule to a specific example, then move it into a new situation. Name the part of each example that fits the rule.',verb:'Build example card',fields:[
  ['rule','Rule or concept in your own words','Negative reinforcement increases a behavior by removing something unpleasant'],
  ['first','First example and how it fits','Buckling removes the annoying seat-belt sound, so buckling becomes more likely'],
  ['second','A different example and how it fits','Finishing a chore stops reminder notifications, so doing it sooner becomes more likely']
 ],example:'For negative reinforcement, compare buckling a seat belt to silence the alarm with finishing a chore to stop an annoying reminder. Name the behavior that increases and what unpleasant thing stops. Check that the behavior actually increases in the scenario.',source:['IES practice guide: Connect abstract and concrete examples','https://ies.ed.gov/ncee/wwc/PracticeGuide/1/WhatWeDo'],reason:'The IES guide recommends connecting abstract rules to concrete representations. Checking the same rule in different settings helps you see what stays the same.'},
 compare:{name:'Contrast cases',desc:'Put two easy-to-confuse concepts side by side. Decide which difference actually changes the answer.',verb:'Build contrast table',fields:[
  ['a','Concept A and a clue that identifies it','Random sampling: who gets selected from a population'],
  ['b','Concept B and a clue that identifies it','Random assignment: which group a participant joins'],
  ['shared','What do both have in common?','Both use chance'],
  ['test','One test question that separates them','Was the random choice used to pick participants or to put them in groups?']
 ],example:'Random sampling and random assignment both use chance. Their difference is what chance decides: who joins the study versus which condition each participant gets. Look for the decision point before choosing.',source:['Schwartz & Bransford: A Time for Telling','https://aaalab.stanford.edu/papers/time_for_telling.pdf'],reason:'The study tested learning from contrasting cases before explanation. This exercise helps you notice a difference, then check it against your course material.'},
 map:{name:'Draw a process',desc:'Build a labeled visual from three stages. Write what each connection does, then compare your diagram with your source.',verb:'Draw my process',fields:[
  ['first','Stage 1','Encoding'],
  ['firstLink','What connects stage 1 to stage 2?','Take in information and form a representation'],
  ['second','Stage 2','Storage'],
  ['secondLink','What connects stage 2 to stage 3?','Access retained information when needed'],
  ['third','Stage 3','Retrieval']
 ],example:'Draw three boxes for encode, store, and retrieve. Label the connections instead of only listing the terms. Then check your drawing against class notes; this simple sequence is a study model, not a complete account of memory.',source:['IES practice guide: Combine graphics with verbal descriptions','https://ies.ed.gov/ncee/wwc/PracticeGuide/1/WhatWeDo'],reason:'The IES guide recommends pairing a diagram with explanatory words. This worksheet is best for a short sequence, not every kind of topic.'},
 errors:{name:'Correct a mistake',desc:'Use a mistake from a quiz, homework, or draft. Find what led you there, record the verified correction, and plan a fresh test.',verb:'Build correction card',fields:[
  ['guess','What did you originally answer?','I said correlation proved cause'],
  ['why','What fooled you?','I treated two things changing together as proof'],
  ['fix','What is the corrected answer and source?','Correlation can’t determine causation by itself; OpenStax Psychology 2.2'],
  ['next','Write a new question to catch the same mistake','Could exercise habits cause both extra sleep and better mood?']
 ],example:'Mistake: “A bigger sample removes every confound.” Repair: a larger sample can improve precision but doesn’t remove a confounding variable. Check your textbook, then test the idea with a new observation-only example.',source:['Metcalfe: Learning from Errors','https://www.annualreviews.org/content/journals/10.1146/annurev-psych-010416-044022'],reason:'The review describes benefits of making errors followed by corrective feedback. Fieldnote records your correction; you still verify it against a source or teacher.'}
};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const keys=Object.keys(methods);
let saved={active:'plan',drafts:{},done:{}}, storageOK=true;
try{
 const found=JSON.parse(localStorage.getItem(K));
 if(found&&typeof found==='object'){
  if(own(methods,found.active))saved.active=found.active;
  for(const key of keys){
   const draft=found.drafts?.[key],done=found.done?.[key];
   if(draft&&typeof draft==='object')saved.drafts[key]=Object.fromEntries(methods[key].fields.map(([k])=>[k,typeof draft[k]==='string'?draft[k].slice(0,480):'']));
   if(done&&typeof done==='object'&&methods[key].fields.every(([k])=>typeof done[k]==='string'&&done[k].trim()))saved.done[key]=Object.fromEntries(methods[key].fields.map(([k])=>[k,done[k].slice(0,480)]));
  }
 }
}catch{}
function save(){
 try{localStorage.setItem(K,JSON.stringify(saved));storageOK=true}
 catch{storageOK=false}
}
function say(text){announce.textContent=text}
function updateMeter(){
 const count=keys.filter(k=>own(saved.done,k)).length;
 progress.textContent=count+' of 5 method worksheets built';
 for(const b of nav.querySelectorAll('button')){
  const key=b.dataset.method;
  b.setAttribute('aria-pressed',String(key===saved.active));
  b.textContent=methods[key].name+(saved.done[key]?' ✓':'');
 }
}
function readOrder(method, data){return methods[method].fields.map(([key,label])=>[label,data[key]])}
function createOutput(method,data){
 const output=create('section',undefined,'sm-output');
 output.setAttribute('aria-label','Built worksheet');
 output.append(create('h4','Your worksheet'));
 function block(label,text){const t=create('div',undefined,'sm-card');t.append(create('strong',label),create('p',text));return t}
 if(method==='map'){
  const ol=create('ol',undefined,'sm-map');
  for(const [key,outLabel] of [['first','firstLink'],['second','secondLink'],['third',null]]){
   const li=create('li');li.append(block('Stage '+(ol.children.length+1),data[key]));
   if(outLabel)li.append(create('span','↓ '+data[outLabel],'sm-map-caption'));
   ol.append(li);
  } output.append(ol);
 }else if(method==='compare'){
  const grid=create('div',undefined,'sm-comparison');
  grid.append(block('Concept A and clue',data.a),block('Concept B and clue',data.b));output.append(grid,block('Shared feature',data.shared),block('Distinguishing question',data.test));
 }else if(method==='plan'){
  output.append(block('If this happens',data.trigger),block('Then do this',data.action),block('If interrupted',data.fallback),block('Done means',data.goal));
 }else{
  for(const [label,value] of readOrder(method,data))output.append(block(label,value));
 }
 output.append(btn('Copy worksheet',async()=>{
  const text=methods[method].name+'\n'+readOrder(method,data).map(([label,value])=>label+'\n'+value).join('\n\n');
  try{await navigator.clipboard.writeText(text);say('Worksheet copied.')}
  catch{say('Clipboard access is unavailable. Select and copy the worksheet text instead.')}
 }));
 return output;
}
function render(focus=false){
 const key=saved.active, method=methods[key], title=create('h3',method.name);
 title.tabIndex=-1;
 const form=create('form',undefined,'sm-form'), grid=create('div',undefined,'sm-fields');
 const entries={};
 for(const [k,label,placeholder] of method.fields){
  const l=create('label',label), field=create('textarea');
  field.name=k;field.rows=2;field.required=true;field.maxLength=480;field.placeholder=placeholder;
  field.value=saved.drafts[key]?.[k]??saved.done[key]?.[k]??'';
  l.append(field);grid.append(l);entries[k]=field;
  field.addEventListener('input',()=>{
   saved.drafts[key]=Object.fromEntries(Object.entries(entries).map(([name,n])=>[name,n.value]));
   save();say(storageOK?'':'Draft is only available for this visit because browser storage is unavailable.');
  });
 }
 const actions=create('div',undefined,'sm-actions');
 const build=create('button',method.verb,'sm-primary');build.type='submit';
 const clear=btn('Clear worksheet',()=>{
  if(!Object.values(entries).some(field=>field.value.trim())&&!saved.done[key]){say('This worksheet is already empty.');return}
  if(!window.confirm('Clear this method’s draft and completed worksheet?'))return;
  delete saved.drafts[key];delete saved.done[key];save();render(true);say(storageOK?'Worksheet cleared.':'Cleared for this visit only; browser storage was unavailable.');
 });actions.append(build,clear);
 form.append(grid,actions);
 const details=create('details',undefined,'sm-example');details.append(create('summary','See an example'),create('p',method.example));
 const evidence=create('details',undefined,'sm-evidence'), source=create('a',method.source[0]);
 source.href=method.source[1];source.target='_blank';source.rel='noopener noreferrer';
 evidence.append(create('summary','Why try it?'),create('p',method.reason),source);
 const outputSlot=create('div');if(saved.done[key])outputSlot.append(createOutput(key,saved.done[key]));
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const absent=Object.values(entries).find(n=>!n.value.trim());
  if(absent){say('Complete every field before building your worksheet.');absent.focus();return}
  const input=Object.fromEntries(Object.entries(entries).map(([k,n])=>[k,n.value.trim()]));
  saved.done[key]=input;save();updateMeter();outputSlot.replaceChildren(createOutput(key,input));
  const outputTitle=outputSlot.querySelector('h4');outputTitle.tabIndex=-1;outputTitle.focus();
  say(storageOK?'Worksheet built and saved in this browser.':'Worksheet built for this visit only.');
 });
 body.replaceChildren(title,create('p',method.desc),details,form,outputSlot,evidence);updateMeter();
 if(focus)title.focus();
}
for(const key of keys){
 const b=btn(methods[key].name,()=>{saved.active=key;save();say('');render(true)});
 b.dataset.method=key;nav.append(b);
}
render();
})();
