/* Study App desk widgets, intentionally browser-local. */
(() => {
  'use strict';
  const key = 'fieldnote.diary.widgets.v1';
  const items = {
    focus: 'Focus', review: 'Reviews Due', capture: 'Quick Capture',
    day: 'Today in Review', goals: 'Goal Map', notes: 'Sticky Notes'
  };
  const paperColors = { yellow:'Butter yellow', pink:'Rose', blue:'Sky blue', green:'Mint' };
  const el = (name, value) => {
    const e = document.createElement(name);
    if (value !== undefined) e.textContent = value;
    return e;
  };
  const clip = (s, n) => typeof s === 'string' ? s.slice(0, n) : '';
  const dateKey = () => new Date().toLocaleDateString('en-CA');
  window.FieldnoteWidgets = { mount(host, { addTask, openTool, drawFocus } = {}) {
    let cache;
    try { cache = JSON.parse(localStorage.getItem(key)); } catch {}
    const state = {
      pinned: [...new Set(Array.isArray(cache?.pinned) ? cache.pinned.filter(id => Object.hasOwn(items,id)) : ['focus','capture'])],
      notes: (Array.isArray(cache?.notes) ? cache.notes : []).filter(n=>n&&typeof n.id==='string').slice(0,30).map(n=>({id:n.id,height:Number.isInteger(n.height)?Math.max(144,Math.min(480,n.height)):180,text:clip(n.text,2000),color:Object.hasOwn(paperColors,n.color)?n.color:"yellow"})),
      goal: clip(cache?.goal,160),
      areas: Array.from({length:8},(_,i)=>({
        name: clip(cache?.areas?.[i]?.name,90),
        actions: Array.from({length:8},(_,j)=>clip(cache?.areas?.[i]?.actions?.[j],160))
      })),
      sent: (Array.isArray(cache?.sent) ? cache.sent : []).filter(a=>a&&typeof a.text==='string').slice(0,80)
    };
    host.classList.add('fn-widgets');
    const status = el('p'); status.className='fn-widget-status'; status.setAttribute('role','status');
    const save = () => {
      try { localStorage.setItem(key,JSON.stringify(state)); return true; }
      catch { status.textContent='Changes are in memory only. Browser storage is unavailable.'; return false; }
    };
    const report = msg => { if(save()) status.textContent=msg; };
    const button = (label, fn) => {
      const b=el('button',label); b.type='button'; b.addEventListener('click',fn); return b;
    };
    const follow = (tool, href) => {
      if (typeof openTool === 'function') return openTool(tool);
      location.href=href;
    };
    const toTask = async (value, b, due = "") => {
      const txt=value.trim();
      if (!txt) { status.textContent='Write an action first.'; return; }
      const reminders=JSON.parse(localStorage.getItem('aster-tasks-v1')||'[]');
      if(reminders.some(t=>!t.done&&t.title.trim().toLowerCase()===txt.toLowerCase()&&t.due===due)){status.textContent='Already in Plan for this date.';return false}
      if (!addTask) { status.textContent='The planner is unavailable in this view.'; return; }
      b.disabled=true;
      try {
        if (await addTask(txt, due) === false) throw new Error('Task rejected');
        state.sent.unshift({text:txt,day:dateKey()}); state.sent=state.sent.slice(0,80);
        report(due?'Reminder added with a due date.':'Added to your reminders.');
        renderDay(); return true;
      } catch { status.textContent='Could not add that task. Try again.'; }
      finally { b.disabled=false; }
    };
    const field = (label,value,max,changed,multi=false) => {
      const l=el('label'); l.append(el('span',label));
      const input=el(multi?'textarea':'input');
      input.value=value; input.maxLength=max;
      if (multi) input.rows=4;
      input.addEventListener('input',()=>changed(input.value));
      l.append(input); return [l,input];
    };
    const top=el('div'); top.className='fn-widget-head';
    const manager=el('div'); manager.hidden=true; manager.className='fn-widget-manager';
    const grid=el('div'); grid.className='fn-widget-grid';
    let disposeFocus=null, noteId=null, noteOrigin=null, area=null, dayContent=null;
    const manage=button('Choose widgets',()=>{
      manager.hidden=!manager.hidden;
      manage.setAttribute('aria-expanded',String(!manager.hidden));
      if(!manager.hidden) manager.querySelector('input')?.focus();
    });
    manage.setAttribute('aria-expanded','false');
    top.append(el('h2','Desk widgets'),manage);
    host.replaceChildren(top,manager,grid,status);
    for(const [id,title] of Object.entries(items)){
      const label=el('label'), box=el('input'); box.type='checkbox'; box.checked=state.pinned.includes(id);
      box.addEventListener('change',()=>{
        state.pinned=state.pinned.filter(k=>k!==id);
        if(box.checked) state.pinned.push(id);
        report(box.checked?title+' pinned.':title+' unpinned.');
        render();
      });
      label.append(box,el('span',title)); manager.append(label);
    }
    const renderDay = () => {
      if(!dayContent) return;
      const log=state.sent.filter(i=>i.day===dateKey());
      dayContent.replaceChildren(el('p',log.length ? 'Actions sent to your planner today:' : 'No actions sent from your widgets today.'));
      if(log.length){ const ul=el('ul'); log.forEach(i=>ul.append(el('li',i.text))); dayContent.append(ul); }
    };
    function drawNotes(body, restoreNote=false, focusEditor=false){
      body.replaceChildren();
      if(noteId){
        const n=state.notes.find(note=>note.id===noteId);
        if(n){
          const [label,input]=field('Sticky note',n.text,2000,v=>{n.text=v;save();},true);
          const close=()=>{noteId=null;drawNotes(body,true);};
          input.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});
          const bar=el('div'); bar.className='fn-widget-actions';
          const discard=button('Delete note',()=>{
            const idx=state.notes.indexOf(n);
            state.notes.splice(idx,1);
            noteId=null; report('Note moved out of your stack.'); drawNotes(body,true);
            const undo=button('Undo delete',()=>{state.notes.splice(idx,0,n); report('Note restored.'); drawNotes(body);});
            body.append(undo); undo.focus();
          });
          const resize=amount=>{
           n.height=Math.min(480,Math.max(144,(n.height||180)+amount));input.style.height=n.height+'px';save()
          };
          input.style.height=(n.height||180)+'px';
          const move=button('Move to front',()=>{
           const idx=state.notes.indexOf(n);if(idx<1)return;
           state.notes.splice(idx,1);state.notes.unshift(n);report('Note moved to the front.');close()
          });
          if(state.notes.indexOf(n)>0)bar.append(move);
          bar.append(button('Shorter',()=>resize(-48)),button('Taller',()=>resize(48)),button('Back to notes',close),discard);
          const paper=el('div'); paper.className='fn-sticky-paper'; paper.dataset.color=n.color;
          const strip=el('div','●  STICKIES'); strip.className='fn-sticky-strip'; strip.setAttribute('aria-hidden','true');
          const colors=el('div'); colors.className='fn-sticky-colors'; colors.setAttribute('role','group'); colors.setAttribute('aria-label','Paper color');
          for(const [key,title] of Object.entries(paperColors)){
            const swatch=button(title,()=>{
              n.color=key;paper.dataset.color=key;save();
              for(const e of colors.children)e.setAttribute('aria-pressed',String(e.dataset.color===key));
            });
            swatch.dataset.color=key;swatch.setAttribute('aria-pressed',String(key===n.color));colors.append(swatch);
          }
          const corner=button('↘',()=>{});corner.className='sa-sticky-resize';corner.setAttribute('aria-label','Resize sticky note with arrow keys or drag');let lastY=null;
          corner.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();lastY=e.clientY;try{corner.setPointerCapture(e.pointerId)}catch{}});
          corner.addEventListener('pointermove',e=>{if(lastY===null)return;resize(Math.round(e.clientY-lastY));lastY=e.clientY});
          for(const t of ['pointerup','pointercancel','lostpointercapture'])corner.addEventListener(t,()=>lastY=null);
          corner.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();resize(e.key==='ArrowDown'?24:-24)});
          paper.append(strip,label,corner);body.append(paper,colors,bar); if(focusEditor) input.focus(); return;
        }
      }
      const add=button('New sticky',()=>{
        if(state.notes.length>=30){status.textContent='The stack holds up to 30 notes.';return;}
        const n={id:globalThis.crypto?.randomUUID?.() ?? String(Date.now()),text:'',color:'yellow'};
        state.notes.unshift(n); noteOrigin=null; noteId=n.id; save(); drawNotes(body,false,true);
      });
      body.append(add);
      if(state.notes.length){
        const stack=el('div'); stack.className='fn-sticky-stack';
        state.notes.forEach((n,i)=>{
          const b=button(n.text.trim().slice(0,92)||'Untitled note',()=>{noteOrigin=n.id;noteId=n.id;drawNotes(body,false,true);});
          b.draggable=true;
          b.ondragstart=e=>e.dataTransfer.setData('application/x-fieldnote-note',n.id);
          b.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-fieldnote-note'))e.preventDefault()};
          b.ondrop=e=>{
           e.preventDefault();const from=state.notes.findIndex(v=>v.id===e.dataTransfer.getData('application/x-fieldnote-note'));
           if(from<0||from===i)return;
           const [note]=state.notes.splice(from,1);state.notes.splice(i,0,note);report('Note moved.');drawNotes(body)
          };
          b.dataset.color=n.color; stack.append(b); if(restoreNote&&noteOrigin===n.id) queueMicrotask(()=>b.focus());
        });
        body.append(stack);
      } else body.append(el('p','Keep a quick thought within reach.'));
      if(restoreNote&&!state.notes.some(n=>n.id===noteOrigin)) add.focus();
    }
    function drawGoals(body, refocus=false){
      body.replaceChildren();
      if (area!==null) {
        const a=state.areas[area];
        const back=button('Back to map',()=>{area=null;drawGoals(body,true);});
        const [label,input]=field('Area '+(area+1),a.name,90,v=>{a.name=v;save();});
        body.append(back,label);
        a.actions.forEach((value,i)=>{
          const row=el('div'); row.className='fn-goal-action';
          const [action,edit]=field('Action '+(i+1),value,160,v=>{a.actions[i]=v;save();});
          const b=button('Add to Today',()=>toTask(edit.value,b));
          b.setAttribute('aria-label','Add action '+(i+1)+' to Today');
          row.append(action,b);body.append(row);
        });
        input.focus();
      } else {
        const map=el('div'); map.className='fn-goal-map';
        const [label,input]=field('Main goal',state.goal,160,v=>{state.goal=v;save();});
        for(let i=0;i<9;i++){
          if(i===4){map.append(label); continue;}
          const idx=i<4?i:i-1;
          const cell=button('',()=>{area=idx;drawGoals(body);});
          const name=state.areas[idx].name||'Area '+(idx+1);
          cell.append(el('small',String(idx+1).padStart(2,'0')),el('span',name));
          map.append(cell);
        }
        body.append(el('p','One main goal, up to eight areas. Start with just one.'),map);
        if(refocus) input.focus();
      }
    }
    function render(focus){
      disposeFocus?.();disposeFocus=null;grid.replaceChildren(); dayContent=null;
      if(!state.pinned.length) grid.append(el('p','No pinned widgets.'));
      for (const [idx,id] of state.pinned.entries()){
        const card=el('section'); card.className='fn-widget-card'; card.dataset.widget=id;
        const heading=el('div'); heading.className='fn-widget-card-head';
        heading.append(el('h3',items[id]));
        const moves=el('div'); moves.className='fn-widget-actions';
        [-1,1].forEach(offset=>{
          const word=offset<0?'Move earlier':'Move later';
          const move=button(offset<0?'↑':'↓',()=>{
            const newIndex=idx+offset;
            [state.pinned[idx],state.pinned[newIndex]]=[state.pinned[newIndex],state.pinned[idx]];
            report(items[id]+' moved.'); render(id);
          });
          move.title=word;
          move.setAttribute('aria-label',word+': '+items[id]);
          move.disabled=idx+offset<0||idx+offset>=state.pinned.length;
          moves.append(move);
        });
        heading.append(moves);card.append(heading);
        const body=el('div');body.className='fn-widget-body';card.append(body);
        if(id==='focus'){disposeFocus=drawFocus?.(body);if(!disposeFocus)body.append(button('Open Focus',()=>follow('focus','/#focus')))}
        if(id==='review') body.append(button('View reviews',()=>follow('review','/study#study-today')));
        if(id==='day'){dayContent=body;renderDay();}
        if(id==='notes') drawNotes(body);
        if(id==='goals') drawGoals(body);
        if(id==='capture'){
          const form=el('form');form.className='fn-capture-form';
          const circle=el('span');circle.className='fn-capture-circle';circle.setAttribute('aria-hidden','true');
          const [label,input]=field('New reminder','',140,()=>{});label.className='fn-capture-entry';
          input.placeholder='What do you need to do?';input.required=true;
          const dueLabel=el('label'); dueLabel.append(el('span','Due date (optional)'));
          const due=el('input');due.type='date';dueLabel.append(due);
          const b=el('button','Add');b.type='submit';
          form.append(circle,label,b,dueLabel);
          const reminders=el('a','Open Reminders in Plan →');reminders.href='study.html#planning';
          const recents=el('div');recents.className='fn-capture-recents';
          function showRecent(){
            const log=state.sent.filter(i=>i.day===dateKey()).slice(0,3);
            recents.replaceChildren();
            if(log.length){const list=el('ul');log.forEach(i=>list.append(el('li',i.text)));recents.append(el('small','Recently added to Plan'),list);}
          }
          form.addEventListener('submit',async e=>{
            e.preventDefault();if(!input.value.trim())return;
            if(await toTask(input.value,b,due.value)){form.reset();showRecent();input.focus();}
          });
          showRecent();body.append(form,recents,reminders);
        }
        grid.append(card);
        if(focus===id) moves.querySelector('button:not([disabled])')?.focus();
      }
    }
    render();
  }};
})();
