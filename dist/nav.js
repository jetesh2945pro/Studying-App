(() => {
 'use strict';
 const root=document.querySelector('.fn-nav')||document.querySelector('.wb-header,.fm-header');
 if(!root)return;
 const onHome=document.body.classList.contains('fn-home');
 for(const a of root.querySelectorAll('.fn-brand,.wb-home,.fm-header a')){
  if(a.getAttribute('href')!=='./')continue;
  a.href='index.html#diary'; a.setAttribute('aria-label','Fieldnote Home');
 }
 const rail=root.querySelector('.fn-navlinks')||root;
 const addLink=(name,href)=>{
  const a=document.createElement('a');a.href=href;a.textContent=name;a.className='fn-direct-link';
  if(name==='Home')rail.prepend(a);else rail.append(a);
  if((name==='Home'&&onHome&&(!location.hash||location.hash==='#diary'))||(name==='Check'&&onHome&&location.hash==='#check'))a.setAttribute('aria-current','page');
 };
 addLink('Home','index.html#diary');addLink('Check','index.html#check');
 let form=root.querySelector('.fn-top-search');
 if(!form){
  form=document.createElement('form');form.className='fn-top-search';
  form.innerHTML='<label class="sr" for="fn-top-query">Search Fieldnote sources</label><input type="search" id="fn-top-query" name="q" required maxlength="160" autocomplete="off" placeholder="Search sources"><button type="submit">Search</button>';
  root.append(form);
 }
 form.hidden=false;form.setAttribute('role','search');form.setAttribute('aria-label','Search Fieldnote sources');
 form.action='index.html#lab';form.method='get';
 if(!onHome)form.addEventListener('submit',e=>{
  e.preventDefault();const q=form.elements.q.value.trim().replace(/\s+/g,' ').slice(0,160);
  if(q)location.href='index.html?q='+encodeURIComponent(q)+'#lab';
 });
 window.addEventListener('hashchange',()=>{
  for(const a of rail.querySelectorAll('.fn-direct-link')){
   const active=onHome&&(a.textContent==='Home'?(!location.hash||location.hash==='#diary'):location.hash==='#check');
   if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  }
 });
})();
