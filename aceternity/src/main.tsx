import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {MotionConfig,useReducedMotion} from 'motion/react';
import Hero from './effects/wispr-flow-text-animation';
import FeyCards from './effects/fey-cards';
import CraftCards from './effects/interface-crafts-cards';
import {GooDropdown} from './effects/gooey-dropdown';
import {StudyCues} from './study/StudyCues';
const views=['Flow','Fey Cards','Craft Cards','Study Controls'] as const;
type View=typeof views[number];
const initial=():View=>({flow:'Flow',fey:'Fey Cards',craft:'Craft Cards',study:'Study Controls'} as Record<string,View>)[location.hash.slice(1)]||'Flow';
const hashes:Record<View,string>={'Flow':'flow','Fey Cards':'fey','Craft Cards':'craft','Study Controls':'study'};
function App(){
 const [view,setView]=useState<View>(initial),[playing,setPlaying]=useState(true);
 const reduce=!!useReducedMotion();
 function choose(value:View){history.replaceState(null,'','#'+hashes[value]);setView(value)}
 const options=[{label:'Open Whiteboard',onClick:()=>{location.href='whiteboard.html'}},{label:'Open Study Sprint',onClick:()=>{location.href='study.html#study-sprint'}},{label:'Open Today',onClick:()=>{location.href='study.html#study-today'}}];
 return <MotionConfig reducedMotion="user">
   <div className="fm-tabs" aria-label="Motion studio sections">
    {views.map(v=><button className="fm-tab" type="button" aria-pressed={v===view} key={v} onClick={()=>choose(v)}>{v}</button>)}
    <div className="fm-mini-menu"><GooDropdown trigger="Go to" items={options} width={190} fill="#d3eced"/></div>
   </div>
   <div className="fm-stage">
    {view==='Flow'&&<section aria-label="Wispr Flow text animation"><div className="fm-controls">
      <div><h2>Wispr Flow</h2><p className="fm-sub">Follow the words along a curve. Turn on Edit path and shape it yourself.</p></div>
      {!reduce&&<button className="fm-control" type="button" onClick={()=>setPlaying(x=>!x)}>{playing?'Pause text':'Play text'}</button>}</div>
      <div className="fm-canvas"><Hero speed={31} fontSize={16} textOpacity={.92} textColor="#a5e6ee" strokeColor="#3e5058" paused={!playing||reduce}/></div>
    </section>}
    {view==='Fey Cards'&&<section aria-label="Fey Cards"><h2>Fey Cards</h2><p className="fm-sub">Hover, focus, or tap a card to spread the stack.</p>
      <div className="fm-canvas"><FeyCards/></div>
      <nav className="fm-tabs" aria-label="Study destinations">{[['Notebook','./#notebook'],['Practice','study.html#study-sprint'],['Whiteboard','whiteboard.html'],['Focus','./#focus'],['Today','study.html#study-today']].map(([label,href])=><a className="fm-control" href={href} key={label}>{label}</a>)}</nav>
    </section>}
    {view==='Craft Cards'&&<section aria-label="Interface Craft Cards"><h2>Interface Craft Cards</h2><p className="fm-sub">Open a card for a short study move, then tap it again to return to the stack.</p><div className="fm-canvas"><CraftCards cardSpacing={135} activeScale={1.03}/></div></section>}
    {view==='Study Controls'&&<StudyCues/>}
   </div>
 </MotionConfig>;
}
const host=document.getElementById('fm-app');if(host)createRoot(host).render(<App/>);
