(()=>{"use strict";
const KEY="fieldnote-pile-misses-v1", seen=new WeakMap();
const date=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
function tomorrow(d=new Date()){const t=new Date(d);t.setDate(t.getDate()+1);return date(t)}
function cards(text){
 const seen=new Set(), result=[];
 for(const raw of text.slice(0,100000).split(/\n+|(?<=[.!?])\s+/)){
  const line=raw.trim().replace(/^[-#*]+\s+/,"");
  const m=/^([^:]{2,70}):\s+(.{3,260})$/.exec(line);
  const w=m?null:line.length>=28&&line.length<=260?[...line.matchAll(/\p{L}{6,}/gu)].sort((a,b)=>b[0].length-a[0].length)[0]:null;
  if(!m&&!w)continue;
  const q=m?"What is "+m[1]+"?":line.slice(0,w.index)+"_____ "+line.slice(w.index+w[0].length).trimStart(),a=m?m[2]:w[0];
  if(seen.has(q))continue;seen.add(q);result.push({q,a});if(result.length===20)break;
 }
 return result
}
if(typeof module!=="undefined"&&module.exports){module.exports={cards,tomorrow};return}
function mount(host){
 if(seen.has(host))return seen.get(host);
 const serial=document.querySelectorAll(".fn-pile").length;
 host.classList.add("fn-pile");
 host.innerHTML='<h3>Study pile</h3><p>Make flashcards from a TXT or Markdown file. Files are read on this device.</p><label for="fn-pile-file-'+serial+'">Choose a file</label> <input type="file" id="fn-pile-file-'+serial+'" accept=".txt,.md,.markdown"><div class="fn-pile-stage"></div><label><input type="checkbox"> Save missed cards for tomorrow on this device</label><div class="fn-pile-options"><button type="button" data-review>Review due cards</button><button type="button" data-clear>Clear saved review cards</button><a href="/study#study-sprint">Full Study Sprint (includes PDF)</a></div><p role="status" class="fn-pile-status"></p>';
 const $=s=>host.querySelector(s), input=$('[type=file]'), save=$('[type=checkbox]'), stage=$(".fn-pile-stage"), status=$(".fn-pile-status");
 let deck=[],i=0,review=false,epoch=0;
 const say=t=>{status.textContent=t};
 const read=()=>{try{const list=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(list)?list.filter(x=>x&&typeof x.q==="string"&&typeof x.a==="string"&&typeof x.due==="string"):[]}catch{return []}};
 const write=list=>{try{localStorage.setItem(KEY,JSON.stringify(list.slice(-150)));return true}catch{return false}};
 const due=()=>read().filter(c=>c.due<=date());
 const update=()=>{$("[data-review]").textContent="Review due cards ("+due().length+")";$("[data-review]").disabled=!due().length;$("[data-clear]").disabled=!read().length};
 function el(tag,text){const node=document.createElement(tag);node.textContent=text;return node}
 function button(text,fn){const b=el("button",text);b.type="button";b.addEventListener("click",fn);return b}
 function show(flipped=false,focus=true){
  stage.replaceChildren();
  if(i>=deck.length){stage.append(el("p","Pile complete."),button("Restart pile",()=>{i=0;show()}));if(focus)stage.querySelector("button").focus();return}
  const c=deck[i], prompt=el("h4",c.q);prompt.tabIndex=-1;
  stage.append(el("p","Card "+(i+1)+" of "+deck.length),prompt);
  if(flipped){
   const answer=el("p",c.a);answer.tabIndex=-1;stage.append(answer);
   stage.append(button("Known",()=>rate(true)),button("Try again tomorrow",()=>rate(false)));if(focus)answer.focus();
  }else{stage.append(button("Flip card",()=>show(true)));if(focus)prompt.focus()}
 }
 function rate(known){
  const c=deck[i], list=read(), other=list.filter(x=>x.q!==c.q||x.a!==c.a);
  if(known&&review){say(write(other)?"Review complete for this card.":"Could not update saved review cards.")}
  else if(!known&&(save.checked||review)){say(write([...other,{q:c.q,a:c.a,due:tomorrow()}])?"Saved for tomorrow.":"Could not save the card on this device.")}
  else if(!known)say("Not saved. Turn on saved review cards to revisit misses tomorrow.");
  else say("Marked known for this session.");
  i++;show();update()
 }
 async function openFile(file){
  const ticket=++epoch;if(!file)return false;
  if(!/\.(txt|md|markdown)$/i.test(file.name)||file.size>2e6){say("Choose TXT or Markdown up to 2 MB, or open Full Study Sprint for PDF.");return false}
  say("Reading "+file.name+"…");
  try{
   const next=cards(await file.text());if(ticket!==epoch)return false;
   if(!next.length){say("No cards found. Try complete sentences or ‘term: definition’ lines.");return false}
   deck=next;i=0;review=false;say(deck.length+" cards from "+file.name+".");show();return true
  }catch{if(ticket===epoch)say("Could not read this file.");return false}
 }
 input.addEventListener("change",()=>{const f=input.files[0];input.value="";openFile(f)});
 $("[data-review]").onclick=()=>{epoch++;deck=due();i=0;review=true;if(deck.length){say("Reviewing saved cards due today.");show()}else{say("No saved cards are due.");update()}};
 $("[data-clear]").onclick=()=>{if(!write([])){say("Could not clear saved cards.");return}if(review){deck=[];stage.replaceChildren();review=false}say("Saved review cards cleared.");update();input.focus()};
 update();
 const api={openFile};seen.set(host,api);return api
}
window.FieldnotePile={mount,openFile:(host,file)=>mount(host).openFile(file)};
})();
