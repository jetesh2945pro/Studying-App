/* Preserve the original form elements and events while giving each choice a visible control. */
(() => {
 const controls=new Map(),sections=new WeakSet();let pending=false;
 const nameFor=s=>s.getAttribute('aria-label')||[...(s.labels||[])].map(l=>[...l.childNodes].filter(n=>n!==s&&!(n.nodeType===1&&n.contains(s))).map(n=>n.textContent).join(' ').trim()).find(Boolean)||s.name||'Options';
 function sync(){
  pending=false;
  for(const d of document.querySelectorAll('details')){
   if(sections.has(d)||d.id==='fn-log-tools'||d.matches('.j-fold'))continue;
   sections.add(d);const attachment=d.id==='coachDocuments';if(!attachment)d.open=true;d.classList.add('fn-inline-section');
   const caption=d.querySelector(':scope > summary');if(!caption)continue;
   const heading=document.createElement('div');heading.className='fn-inline-heading';heading.setAttribute('role','heading');heading.setAttribute('aria-level','3');
   if(caption.id){heading.id=caption.id;caption.removeAttribute('id')}
   heading.append(...caption.childNodes);caption.hidden=true;caption.setAttribute('aria-hidden','true');caption.tabIndex=-1;caption.after(heading);
  }
  for(const [s,g] of controls)if(!s.isConnected){g.remove();controls.delete(s)}
  for(const s of document.querySelectorAll('select:not([multiple])')){
   let g=controls.get(s);const label=controls.get(s)?.getAttribute('aria-label')||nameFor(s);
   if(!g){
    g=document.createElement('span');g.className='fn-visible-options';g.setAttribute('role','group');g.setAttribute('aria-label',label);
    s.classList.add('fn-native-choice');s.tabIndex=-1;s.setAttribute('aria-hidden','true');
    const labelElement=s.closest('label');
    if(labelElement)labelElement.insertAdjacentElement('afterend',g);else s.insertAdjacentElement('afterend',g);
    controls.set(s,g);
   }
   const entries=[...s.options].map(o=>[o.value,o.textContent,o.disabled||o.parentElement.disabled===true]);
   const signature=JSON.stringify(entries);
   if(g.dataset.signature!==signature){
    g.dataset.signature=signature;g.replaceChildren();
    const numeric=entries.length>20&&entries.every((o,i)=> /^\d+$/.test(o[0])&&Number(o[0])===Number(entries[0][0])+i);
    if(numeric){
     const input=document.createElement('input');input.type='number';input.min=entries[0][0];input.max=entries.at(-1)[0];input.step='1';input.setAttribute('aria-label',label);
     input.addEventListener('change',()=>{s.value=String(Math.max(+input.min,Math.min(+input.max,+input.value||0)));fire(s)});g.append(input);
    }else for(const [value,title,unavailable] of entries){
     const b=document.createElement('button');b.type='button';b.textContent=title;b.dataset.value=value;b.dataset.unavailable=String(unavailable);
     b.addEventListener('click',()=>{s.value=value;fire(s)});g.append(b);
    }
   }
   g.hidden=s.hidden||s.closest('label')?.hidden===true;
   for(const b of g.children){
    b.disabled=s.disabled||b.dataset.unavailable==='true';
    if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(b.dataset.value===s.value));
    else if(document.activeElement!==b)b.value=s.value;
   }
  }
 }
 function fire(s){s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));sync()}
 function schedule(){if(!pending){pending=true;requestAnimationFrame(sync)}}
 new MutationObserver(mutations=>{
  if(mutations.some(m=>m.type==='attributes'?m.target.matches('select,option,details'):!m.target.closest?.('.fn-visible-options')&&[...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&(n.matches('select,option,details')||n.querySelector('select,details')))))schedule();
 }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open','disabled','selected']});
 for(const event of ['change','fieldnote-timer-change','hashchange','pageshow'])window.addEventListener(event,schedule);
 sync();
})();
