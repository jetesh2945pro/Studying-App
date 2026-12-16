'use strict';
(() => {
const $=id=>document.getElementById(id);
const el=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node};
$('reading-form').addEventListener('submit',e=>{
 e.preventDefault();
 const [first,last,days,review]=['first','last','days','review'].map(k=>Number(e.target.elements[k].value));
 const out=$('reading-days'), status=$('reading-status');out.replaceChildren();
 if(last<first||review>=days){status.textContent='Last page must follow first page, and at least one day must be for reading.';return}
 const pages=last-first+1,n=days-review,base=Math.floor(pages/n),extra=pages%n;
 let page=first;
 for(let i=0;i<days;i++){
  const count=i<n?base+Number(i<extra):0;
  const li=el('li',''), label=el('strong','Day '+(i+1)), details=el('small',count?(count===1?'Page '+page:'Pages '+page+'–'+(page+count-1)):i<n?'Reading buffer':'Review and self-test');
  li.append(label,details);out.append(li);page+=count;
 }
 status.textContent=pages+' pages across '+n+' reading '+(n===1?'day':'days')+(review?' plus '+review+' for review.':'.');
});
const ids=['cn-title','cn-cues','cn-notes','cn-summary'], key='aster-cornell-v1';
try{
 const saved=JSON.parse(localStorage.getItem(key));
 if(saved) for(const id of ids) if(typeof saved[id]==='string')$(id).value=saved[id];
}catch{}
for(const id of ids) $(id).addEventListener('input',()=>{
 try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(ids.map(k=>[k,$(k).value]))));$('cn-status').textContent='Saved in this browser. These notes are not passphrase-protected.'}
 catch{$('cn-status').textContent='Could not save in this browser. Export a copy to keep your notes.'}
});
$('cn-hide').onclick=()=>{
 const b=$('cn-hide'), hide=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(hide));
 $('cn-detail').hidden=$('cn-summary-wrap').hidden=hide;
 b.textContent=hide?'Reveal notes':'Hide notes to practice';
};
$('cn-export').onclick=()=>{
 const [title,cues,notes,summary]=ids.map(id=>$(id).value.trim());
 if(!title&&!cues&&!notes&&!summary){$('cn-status').textContent='Write a note before exporting.';return}
 const href=URL.createObjectURL(new Blob(['# '+(title||'Cornell notes')+'\n\n## Cues\n\n'+cues+'\n\n## Notes\n\n'+notes+'\n\n## Summary\n\n'+summary+'\n'],{type:'text/markdown;charset=utf-8'}));
 const a=document.createElement('a');a.href=href;a.download='Fieldnote-Cornell-Notes.md';a.click();setTimeout(()=>URL.revokeObjectURL(href),30000);
};
const cf=$('citation-form'), fields=cf.elements, clean=s=>String(s||'').trim().replace(/\s+/g,' ');
try{
 const src=JSON.parse(sessionStorage.getItem('aster-citation-handoff'));sessionStorage.removeItem('aster-citation-handoff');
 if(location.hash==='#citations'&&src){
  for(const k of ['title','url','author','year'])if(typeof src[k]==='string')fields[k].value=src[k];
  $('citation-status').textContent='Source details filled in. Check the author and publication details before citing.';
 }
}catch{}
cf.addEventListener('submit',e=>{
 e.preventDefault();
 const [title,author,publisher,year,url,style]=['title','author','publisher','year','url','style'].map(k=>clean(fields[k].value));
 const status=$('citation-status'),output=$('citation-output');
 let source;
 try{source=new URL(url);if(!['http:','https:'].includes(source.protocol)||source.username||source.password)throw Error()}catch{status.textContent='Enter a normal http or https source URL.';$('citation-copy').disabled=true;return}
 if(!title){status.textContent='Add a title.';return}
 const end=s=>/[.!?]$/.test(s)?s:s+'.';
 output.value=style==='mla'?[author?end(author):'','“'+end(title)+'”',publisher?publisher+',':'',year?year+',':'',source.href].filter(Boolean).join(' '):style==='apa'?[author?end(author):end(title),'('+(year||'n.d.')+').',author?end(title):'',publisher?end(publisher):'',source.href].filter(Boolean).join(' '):title+' — '+source.href;
 $('citation-output-label').hidden=false;$('citation-copy').disabled=false;status.textContent='Draft ready. Verify it against your assignment requirements.';
});
$('citation-copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('citation-output').value);$('citation-status').textContent='Citation copied.'}
 catch{$('citation-output').focus();$('citation-output').select();$('citation-status').textContent='Citation selected. Use your copy shortcut.'}
};
for(const b of document.querySelectorAll('[data-shelf]'))b.onclick=()=>{
 for(const other of document.querySelectorAll('[data-shelf]')) other.setAttribute('aria-pressed',String(other===b));
 let n=0;
 for(const li of document.querySelectorAll('#shelf-results [data-subject]')){li.hidden=b.dataset.shelf!=='all'&&li.dataset.subject!==b.dataset.shelf;if(!li.hidden)n++}
 $('shelf-status').textContent=n+' resources shown.';
};
})();
