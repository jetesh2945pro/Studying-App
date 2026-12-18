'use strict';
(() => {
 const preview=el('notePreview'), toggle=el('notePreviewToggle'), label=el('noteBodyLabel');
 const format=[...document.querySelectorAll('[data-note-mark]')];
 function change(start,end,text,cursor=start+text.length){
  if(body.disabled)return;
  body.setRangeText(text,start,end,'end');
  body.setSelectionRange(cursor,cursor);
  body.dispatchEvent(new Event('input',{bubbles:true}));
 }
 function paintPreview(){
  preview.replaceChildren();if(preview.hidden||body.disabled)return;
  let list=null,off=0;
  for(const line of body.value.split('\n')){
   const m=line.match(/^(\s*)[-*]\s+\[([ xX])\]\s+(.*)$/), bullet=line.match(/^\s*[-*]\s+(.*)$/), h=line.match(/^#{1,3}\s+(.*)$/);
   if(m||bullet){
    if(!list){list=document.createElement('ul');preview.append(list)}
    const li=document.createElement('li');list.append(li);
    if(m){
     const lab=document.createElement('label'),box=document.createElement('input');box.type='checkbox';box.checked=m[2]!==' ';
     const at=off+line.indexOf('[')+1;box.onchange=()=>{const i=[...preview.querySelectorAll('input')].indexOf(box);change(at,at+1,box.checked?'x':' ');preview.querySelectorAll('input')[i]?.focus()};
     lab.append(box,document.createTextNode(m[3]));li.append(lab);
    }else li.textContent=bullet[1];
   }else{
    list=null;
    if(line.trim()){const node=document.createElement(h?'h4':'p');node.textContent=h?h[1]:line;preview.append(node)}
   }
   off+=line.length+1;
  }
  if(!preview.children.length){const p=document.createElement('p');p.textContent='Write a note first.';preview.append(p)}
 }
 function readMode(on){body.hidden=label.hidden=on;toggle.setAttribute('aria-pressed',String(on));toggle.textContent=on?'Edit note':'Read & check off';preview.hidden=!on;paintPreview()}
 toggle.onclick=()=>{if(!body.disabled)readMode(preview.hidden)};
 for(const b of format)b.onclick=()=>{
  if(body.disabled)return;
  if(!preview.hidden)readMode(false);
  const from=body.value.lastIndexOf('\n',body.selectionStart-1)+1, end=body.selectionEnd;
  const chosen=body.value.slice(from,end), replacement=chosen.split('\n').map(line=>b.dataset.noteMark+line.replace(/^\s*(?:[-*]\s+(?:\[[ xX]\]\s+)?|#{1,3}\s+)/,'')).join('\n');
  change(from,end,replacement);body.focus();
 };
 body.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.shiftKey||body.disabled||body.selectionStart!==body.selectionEnd)return;
  const end=body.selectionStart, start=body.value.lastIndexOf('\n',end-1)+1, line=body.value.slice(start,end);
  const p=line.match(/^(\s*[-*]\s+(?:\[[ xX]\]\s+)?)(.*)$/);
  if(!p)return;e.preventDefault();
  if(!p[2].trim())change(start,end,'\n');
  else change(end,end,'\n'+p[1].replace(/\[[xX]\]/,'[ ]'));
 });
 body.addEventListener('input',paintPreview);
 document.addEventListener('aster-note-privacy',()=>{
  for(const b of [toggle,...format])b.disabled=body.disabled;
  if(body.disabled){readMode(false);preview.replaceChildren();el('vaultForm').closest('details').open=true}
 });
 if(body.disabled)document.dispatchEvent(new Event('aster-note-privacy'));
})();
let editingReminderId=null, taskWake=null;
function renderTaskReminders(){
 if(taskWake!==null){clearTimeout(taskWake);taskWake=null;}
 const now=Date.now(), valid=tasks.filter(t=>!t.done&&t.remindAt&&!t.reminderCleared).map(t=>Date.parse(t.remindAt));
 const count=valid.filter(at=>at<=now).length;
 const next=valid.reduce((m,at)=>at>now&&at<m?at:m,Infinity);
 if(!document.hidden&&Number.isFinite(next))taskWake=setTimeout(renderTaskReminders,Math.min(2147483000,next-now+100));
 el('taskReminderBanner').hidden=!count;
 const message=count===1?'One task reminder is due.':count?count+' task reminders are due.':'';
 if(el('taskReminderText').textContent!==message)el('taskReminderText').textContent=message;
}
(() => {
 const editor=el('taskReminderEditor'), when=el('taskReminderAt'), form=el('taskReminderForm');
 const close=()=>{editingReminderId=null;editor.hidden=true};
 el('taskReminderOpen').onclick=taskJump;
 el('taskReminderDismiss').onclick=()=>{for(const t of tasks)if(!t.done&&t.remindAt&&Date.parse(t.remindAt)<=Date.now())t.reminderCleared=true;taskWrite('Due reminder banner dismissed. Tasks are unchanged.')};
 el('taskReminderCancel').onclick=close;
 el('taskReminderRemove').onclick=()=>{
  const task=tasks.find(x=>x.id===editingReminderId);if(!task)return close();
  delete task.remindAt;delete task.reminderCleared;close();taskWrite('Reminder removed.');
 };
 form.onsubmit=e=>{
  e.preventDefault();const task=tasks.find(x=>x.id===editingReminderId), stamp=new Date(when.value);
  if(!task)return close();
  if(!Number.isFinite(+stamp)||+stamp<=Date.now()){el('taskStatus').textContent='Pick a reminder time in the future.';return}
  task.remindAt=when.value;delete task.reminderCleared;close();taskWrite('Reminder set for '+stamp.toLocaleString()+'.');
 };
 function makeCalendar(t){
  const start=new Date(t.remindAt);if(!Number.isFinite(+start))return;
  const next=new Date(+start+15*60000), summary=icsText(t.title);
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','CALSCALE:GREGORIAN','PRODID:-//Study App//Task Reminders//EN','BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@aster.local','DTSTAMP:'+utcDate(new Date()),'DTSTART:'+utcDate(start),'DTEND:'+utcDate(next),'SUMMARY:'+summary,'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:'+summary,'END:VALARM','END:VEVENT','END:VCALENDAR'];
  const href=URL.createObjectURL(new Blob([lines.map(fold).join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'})), link=document.createElement('a');
  link.href=href;link.download='aster-task-reminder.ics';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(href),3000);
  el('taskStatus').textContent='Open the calendar file to add the reminder to your calendar. Check the alert after importing.';
 }
 el('taskList').addEventListener('click',e=>{
  const b=e.target.closest('[data-task-reminder],[data-task-calendar]');if(!b)return;
  const t=tasks.find(x=>x.id===(b.dataset.taskReminder||b.dataset.taskCalendar));if(!t)return;
  if(b.dataset.taskCalendar){makeCalendar(t);return}
  editingReminderId=t.id;editor.hidden=false;when.value=t.remindAt||'';editor.scrollIntoView({block:'nearest'});when.focus();el('taskStatus').textContent='Reminder for “'+t.title+'”.';
 });
 document.addEventListener('visibilitychange',renderTaskReminders);
 window.addEventListener('focus',renderTaskReminders);
 renderTaskReminders();
})();
