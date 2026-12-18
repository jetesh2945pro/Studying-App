/* Calendar and Reminders share the existing planner and Notebook records. */
(() => {
'use strict';
const make = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const btn = (text, label, handler, className) => {
  const node = make('button', text, className);
  node.type = 'button';
  if (label) node.setAttribute('aria-label', label);
  node.addEventListener('click', handler);
  return node;
};
const dateLabel = (date, options) => new Date(date + 'T12:00:00').toLocaleDateString(undefined, options);
const iso = date => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
let selected, filter = 'open',undoTask;
window.FieldnotePlannerPanel = (ctx) => {
  const { tasks, sessions, rows, read, put, taskKey, refresh, notify, today, valid } = ctx;
  selected ||= today;
  const panel = make('div', '', 'fn-planner-panel');
  const cal = make('section', '', 'fn-planner-paper fn-calendar');
  const reminders = make('section', '', 'fn-planner-paper fn-reminders');
  cal.setAttribute('aria-labelledby', 'fn-calendar-title');
  reminders.setAttribute('aria-labelledby', 'fn-reminders-title');
  panel.append(cal, reminders);
  const commit = (next, message, focusId, afterWrite) => {
    if (!put(taskKey, next)) return false;
    afterWrite?.();
    document.dispatchEvent(new Event('fieldnote-tasks-change'));
    refresh();
    notify(message);
    if (focusId) document.getElementById(focusId)?.focus({preventScroll:true});
    return true;
  };
  const entries = [...tasks.filter(t => !t.done && valid(t.due || '')).map(t => ({date:t.due, title:t.title, type:'Deadline'})), ...sessions.map(s => ({date:s.date, title:s.title, type:'Study session', detail:s.minutes+' min'}))];
  const dateNav = make('div', '', 'fn-planner-month');
  const monthTitle = make('h3', '', 'fn-planner-large');
  monthTitle.id = 'fn-calendar-title';
  const dayTitle = make('h4', '', 'fn-planner-day-title');
  const grid = make('div', '', 'fn-planner-month-grid');
  const agenda = make('ul', '', 'fn-planner-agenda');
  const legend = make('p', 'Coral: deadline · Lime: study session', 'fn-planner-meta');
  const draw = (focusDate = false) => {
    const base = new Date(selected+'T12:00:00'), y = base.getFullYear(), m = base.getMonth();
    monthTitle.textContent = base.toLocaleDateString(undefined,{month:'long',year:'numeric'});
    grid.replaceChildren();
    for (const day of ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']) grid.append(make('span',day,'fn-calendar-weekday'));
    const start = new Date(y,m,1).getDay(), length = new Date(y,m+1,0).getDate();
    let focus;
    for(let i=0;i<start;i++) grid.append(make('span'));
    for (let d=1;d<=length;d++) {
      const date = iso(new Date(y,m,d)), events = entries.filter(e=>e.date===date);
      const dayButton = btn(String(d),dateLabel(date,{weekday:'long',month:'long',day:'numeric',year:'numeric'})+(events.length?', '+events.length+(events.length===1?' event':' events'):''),()=>{selected=date;draw(true)},'fn-calendar-date');
      dayButton.setAttribute('aria-pressed',String(date===selected));
      if(date===today) dayButton.setAttribute('aria-current','date');
      const dots=make('span','','fn-calendar-dots'); dots.setAttribute('aria-hidden','true');
      for(const type of ['Deadline','Study session']) if(events.some(e=>e.type===type)) dots.append(make('i','',type==='Deadline'?'fn-calendar-deadline':'fn-calendar-session'));
      dayButton.append(dots);
      grid.append(dayButton);
      if(date===selected) focus=dayButton;
    }
    dayTitle.textContent=dateLabel(selected,{weekday:'long',month:'short',day:'numeric'});
    agenda.replaceChildren();
    for(const e of entries.filter(e=>e.date===selected)){
      const li=make('li', '', e.type==='Deadline'?'fn-agenda-deadline':'fn-agenda-session');
      li.append(make('strong',e.title),make('span',e.type+(e.detail?' · '+e.detail:''),'fn-planner-meta'));
      agenda.append(li);
    }
    if(!agenda.children.length) agenda.append(make('li','Nothing scheduled for this day.','fn-planner-meta'));
    if(focusDate) focus?.focus({preventScroll:true});
  };
  const move = delta => {
    const start=new Date(selected+'T12:00:00');
    const year=start.getFullYear(), month=start.getMonth()+delta;
    const max=new Date(year,month+1,0).getDate();
    selected=iso(new Date(year,month,Math.min(max,start.getDate())));
    draw();
  };
  dateNav.append(btn('‹','Previous month',()=>move(-1)),btn('Today',null,()=>{selected=today;draw()}),btn('›','Next month',()=>move(1)));
  const calendarHeading = make('div','','fn-planner-heading');
  calendarHeading.append(monthTitle,dateNav);
  cal.append(make('p','Study calendar','fn-planner-tag'),calendarHeading,grid,legend,dayTitle,agenda);
  draw();

  const title = make('h3','Reminders','fn-planner-large'); title.id='fn-reminders-title';
  const list = make('ul','','fn-reminders-list');
  const status = make('span','','fn-planner-meta'); status.setAttribute('role','status');
  const filters = make('div','','fn-reminders-filters');
  const drawList = () => {
    list.replaceChildren();
    for (const b of filters.children) b.setAttribute('aria-pressed',String(b.dataset.filter===filter));
    const found=tasks.filter(t=>filter==='all'||(t.done?filter==='done':filter==='open')).sort((a,b)=>Number(a.done)-Number(b.done)||(a.due||'9999').localeCompare(b.due||'9999'));
    for (const t of found) {
      const row=make('li','','fn-reminder-item');
      const label=make('label','','fn-reminder-label');
      const check=make('input'); check.type='checkbox'; check.checked=!!t.done;
      check.id='fn-reminder-'+t.id;
      const mark=make('span','','fn-reminder-mark'); mark.setAttribute('aria-hidden','true');
      const copy=make('span','','fn-reminder-copy'); copy.append(make('span',t.title,'fn-reminder-title'));
      const detail=[valid(t.due || '')?dateLabel(t.due,{month:'short',day:'numeric',year:'numeric'}):'',t.remindAt&&Number.isFinite(Date.parse(t.remindAt))?'Reminder '+new Date(t.remindAt).toLocaleString():''].filter(Boolean).join(' · ');
      if(detail) copy.append(make('small',detail,t.due<today&&!t.done?'fn-reminder-overdue':'fn-planner-meta'));
      check.addEventListener('change',()=>{
        const done=check.checked;
        const before=read('fieldnote-diary-done-v1',{}),now=rows(taskKey).find(x=>x.id===t.id);
        if(JSON.stringify(now)!==JSON.stringify(t)){refresh();notify('List changed. Check this reminder again.');return}
        if(!commit(rows(taskKey).map(x=>x.id===t.id?{...x,done}:x),done?'Reminder completed.':'Reminder reopened.',filter==='all'?check.id:'fn-reminders-filter-'+filter,()=>{
          const key='fieldnote-diary-done-v1', stored=read(key,{});
          const diary=stored&&typeof stored==='object'&&!Array.isArray(stored)?{...stored}:{};
          for(const day of Object.keys(diary)) if(Array.isArray(diary[day])){
            diary[day]=diary[day].filter(x=>x?.id!==t.id);
            if(!diary[day].length)delete diary[day];
          }
          if(done)diary[today]=[...(Array.isArray(diary[today])?diary[today]:[]),{id:t.id,title:t.title}].slice(-200);
          if(put(key,diary))undoTask={before,after:diary,item:t,done};
          else notify('Reminder saved, but the diary could not be updated.');
        }))check.checked=!done;
      });
      label.append(check,mark,copy);row.append(label);list.append(row);
      if(!t.done){
       const edit=btn('Edit','Edit '+t.title,()=>{
        if(row.querySelector('form'))return;
        const form=make('form','','j-edit'),name=make('input'),date=make('input'),ok=make('button','Save edit');
        name.value=t.title;name.maxLength=140;name.required=true;name.setAttribute('aria-label','Reminder name');
        date.type='date';date.value=t.due;date.setAttribute('aria-label','Due date');
        form.append(name,date,ok,btn('Cancel',null,()=>{form.remove();edit.focus()}));
        if(t.remindAt)form.append(make('small','Editing the due date keeps the original alert time.'));
        form.onsubmit=e=>{
         e.preventDefault();const title=name.value.trim(),due=date.value,current=rows(taskKey);
         if(!title||due&&!valid(due)){status.textContent='Enter a name and valid date.';return}
         if(JSON.stringify(current.find(x=>x.id===t.id))!==JSON.stringify(t)){status.textContent='Reminder changed. Reopen Plan to refresh.';return}
         if(current.some(x=>x.id!==t.id&&!x.done&&x.title===title&&x.due===due)){status.textContent='Already in Plan.';return}
         commit(current.map(x=>x.id===t.id?{...x,title,due}:x),'Reminder updated.',check.id)
        };row.append(form);name.focus()
       },'j-edit-btn');row.append(edit)
      }
    }
    if(!found.length) list.append(make('li',filter==='done'?'No completed reminders yet.':'You’re clear here. Add a reminder when you need one.','fn-planner-meta'));
  };
  for (const [id,name] of [['open','Open'],['done','Completed'],['all','All']]) {
    const b=btn(name,null,()=>{filter=id;drawList()}); b.dataset.filter=id;b.id='fn-reminders-filter-'+id;filters.append(b);
  }
  const form=make('form','','fn-reminder-form');
  const what=make('input');what.id='fn-reminder-input';what.type='text';what.required=true;what.maxLength=140;what.placeholder='What do you need to do?';what.setAttribute('aria-label','Reminder title');
  const due=make('input');due.type='date';due.setAttribute('aria-label','Due date (optional)');
  const submit=make('button','+ Add reminder','fn-solid');submit.type='submit';
  form.append(what,due,submit);
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const name=what.value.trim(), current=rows(taskKey);
    if(!name) return;
    if(due.value&&!valid(due.value)){status.textContent='Choose a valid date.';return}
    if(current.some(t=>!t.done&&t.title.trim().toLowerCase()===name.toLowerCase()&&t.due===due.value)){status.textContent='Already on your list.';return}
    if(current.length>=200){status.textContent='The list is full. Remove an old reminder first.';return}
    filter='open';
    commit([...current,{id:crypto.randomUUID(),title:name,due:due.value,done:false}],'Reminder added.','fn-reminder-input');
  });
  const heading=make('div','','fn-planner-heading');
  heading.append(title,make('span',String(tasks.filter(t=>!t.done).length),'fn-reminder-count'));
  const notebook=make('a','Open the full to-do list');notebook.href='./#outlineTasks';
  reminders.append(make('p','Your list','fn-planner-tag'),heading,filters,form,status,list,notebook);
  if(undoTask){
   const u=undoTask,dayKey='fieldnote-diary-done-v1';
   const undo=btn(u.done?'Undo completion':'Undo reopen',null,()=>{
    const latest=rows(taskKey),found=latest.find(t=>t.id===u.item.id);
    if(JSON.stringify(found)!==JSON.stringify({...u.item,done:u.done})||JSON.stringify(read(dayKey,{}))!==JSON.stringify(u.after)){
     undoTask=null;refresh();notify('Work changed. Use the list to edit it.');return
    }
    if(!put(dayKey,u.before))return;
    undoTask=null;
    if(!commit(latest.map(x=>x.id===u.item.id?u.item:x),'Restored reminder.','fn-reminders-filter-'+filter)){put(dayKey,u.after);undoTask=u}
   },'rc-undo');
   status.after(undo)
  }
  drawList();
  return panel;
};
})();
