/* An editorial daily timeline over existing local study records. */
(() => {
  'use strict';
  const timelineKey='fieldnote-diary-timeline-v1';
  const keys=['aster-study-checkin-v1','fieldnote-diary-done-v1','fieldnote-diary-v1',timelineKey];
  const read=(k, fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}};
  const list=v=>Array.isArray(v)?v:[];
  const str=v=>typeof v==='string'?v:'';
  const dayKey=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].map((v,i)=>String(v).padStart(i?2:4,'0')).join('-');};
  const make=(tag,txt)=>{const node=document.createElement(tag);if(txt!==undefined)node.textContent=txt;return node;};
  window.FieldnoteTimeline={mount(host,{dayInput,openTask,openReview}={}){
    host.classList.add('fn-diary-timeline');
    const header=make('h2','Study timeline');
    const roll=make('p');roll.className='fn-timeline-total';
    const timeline=make('ol');timeline.className='fn-timeline-events';
    const feedback=make('p');feedback.className='fn-timeline-feedback';feedback.setAttribute('role','status');
    const label=make('label');const prompt=make('span','Reflection or open question');
    const area=make('textarea');area.rows=2;area.maxLength=1200;area.placeholder='What clicked, or what do you still want to figure out?';
    label.append(prompt,area);
    const save=make('button','Save reflection');save.type='button';
    const edit=make('div');edit.className='fn-timeline-edit';edit.append(label,save,feedback);
    host.replaceChildren(header,roll,timeline,edit);
    let selected=null, dirty=false;
    const drafts=new Map();
    const row=(kind,title)=>{
      const li=make('li');const tag=make('span',kind);tag.className='fn-timeline-kind';
      const body=make('div');body.append(make('h3',title));li.append(tag,body);timeline.append(li);return body;
    };
    const addLink=(body,label,fn)=>{
      const b=make('button',label);b.type='button';b.addEventListener('click',fn);body.append(b);
    };
    const refresh=()=>{
      const day=/^\d{4}-\d{2}-\d{2}$/.test(dayInput?.value??'')?dayInput.value:dayKey();
      if(day!==selected){
        selected=day;dirty=drafts.has(day);
        feedback.textContent=dirty?'Unsaved reflection.':'';
        if(dirty)area.value=drafts.get(day);
      }
      const reflection=str(read(timelineKey,{})?.[day]);
      if(!dirty)area.value=reflection;
      const sessions=list(read(keys[0],[])).filter(x=>x?.date===day&&str(x.topic).trim()&&Number.isFinite(x.minutes)&&x.minutes>=0);
      const done=list(read(keys[1],{})?.[day]).filter(x=>str(x?.title).trim());
      const diary=read(keys[2],{})?.[day];
      const minutes=sessions.reduce((sum,s)=>sum+s.minutes,0);
      roll.textContent=[sessions.length?sessions.length+(sessions.length===1?' session':' sessions'):'',sessions.length?minutes+' min':'',done.length?done.length+(done.length===1?' task completed':' tasks completed'):''].filter(Boolean).join(' · ')||'No activity logged for this day yet.';
      timeline.replaceChildren();
      for(const s of sessions){
        const body=row('Study session',s.topic+' · '+s.minutes+' min');
        if(str(s.learned).trim())body.append(make('p','Learned: '+s.learned));
        if(str(s.next).trim())body.append(make('p','Next: '+s.next));
      }
      for(const t of done){
        const body=row('Completed',t.title);
        if(typeof openTask==='function'&&str(t.id))addLink(body,'Open task',()=>openTask(t.id));
      }
      if(str(diary?.note).trim())row('Diary','Entry saved');
      if(str(diary?.next).trim())row('Pick up here',diary.next);
      if(reflection.trim()) row('Reflection',reflection);
      timeline.hidden=!timeline.children.length;
    };
    area.addEventListener('input',()=>{dirty=true;drafts.set(selected,area.value);feedback.textContent='Unsaved reflection.';});
    save.addEventListener('click',()=>{
      const data=read(timelineKey,{});
      const next=data&&typeof data==='object'&&!Array.isArray(data)?data:{};
      const value=area.value.trim().slice(0,1200);
      if(value) next[selected]=value;else delete next[selected];
      try{localStorage.setItem(timelineKey,JSON.stringify(next));drafts.delete(selected);dirty=false;refresh();feedback.textContent=value?'Reflection saved.':'Reflection cleared.';}
      catch{feedback.textContent='Browser storage is unavailable. Your text is still in the editor.';}
    });
    dayInput?.addEventListener('change',refresh);dayInput?.addEventListener('input',refresh);
    window.addEventListener('fieldnote-study-log-change',refresh);
    window.addEventListener('storage',e=>{if(e.key===null||keys.includes(e.key))refresh();});
    refresh();
    return {refresh};
  }};
})();
