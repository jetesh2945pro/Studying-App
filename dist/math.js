'use strict';
(() => {
  const L=Object.freeze({ 'A+':4,A:4,'A-':3.7,'B+':3.3,B:3,'B-':2.7,'C+':2.3,C:2,'C-':1.7,'D+':1.3,D:1,'D-':.7,F:0 });
  const units={
    Length:{Meter:1,Kilometer:1000,Centimeter:.01,Millimeter:.001,Inch:.0254,Foot:.3048,Yard:.9144,Mile:1609.344},
    Area:{'Square meter':1,'Square foot':.09290304,'Square kilometer':1e6,Acre:4046.8564224,Hectare:1e4},
    Volume:{Liter:1,Milliliter:.001,'US gallon':3.785411784,'US cup':.2365882365,'US fluid ounce':.0295735295625},
    Mass:{Gram:1,Kilogram:1000,Milligram:.001,Ounce:28.349523125,Pound:453.59237},
    Time:{Second:1,Millisecond:.001,Minute:60,Hour:3600,Day:86400,Week:604800},
    Speed:{'Meters/second':1,'Kilometers/hour':1/3.6,'Miles/hour':.44704,Knot:1852/3600},
    Temperature:{Celsius:null,Fahrenheit:null,Kelvin:null}
  };
  const own=(obj,key)=>Object.hasOwn(obj,key);
  const convert=(kind,n,from,to)=>{
    if(!own(units,kind)||!own(units[kind],from)||!own(units[kind],to)||!Number.isFinite(n))throw Error('Choose valid units and enter a value.');
    if(kind!=='Temperature')return n*units[kind][from]/units[kind][to];
    const c=from==='Fahrenheit'?(n-32)*5/9:from==='Kelvin'?n-273.15:n;
    if(c < -273.150000001)throw Error('Temperature cannot be below absolute zero.');
    return to==='Fahrenheit'?c*9/5+32:to==='Kelvin'?c+273.15:c;
  };
  function gpa(rows){
    let credits=0,points=0;
    for(const [grade,weight] of rows){
      if(!own(L,grade)||!Number.isFinite(weight)||weight<=0||weight>99)throw Error('Use a valid letter grade and credits greater than zero.');
      points+=L[grade]*weight;credits+=weight;
    }
    if(!credits)throw Error('Add at least one graded course.');
    return {value:points/credits,credits};
  }
  function targetScore(current,target,weight){
    if(![current,target,weight].every(x=>Number.isFinite(x)&&x>=0&&x<=100)||weight<=0)throw Error('Enter percentages between 0 and 100, with a final weight above 0.');
    return (target-current*(1-weight/100))/(weight/100);
  }

  function compile(raw,config={}){
    let s=String(raw).trim().toLowerCase().replace(/\by\s*=\s*/,'').replace(/−/g,'-').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/π/g,'pi');
    if(!s||s.length>160)throw Error('Enter an expression of 160 characters or fewer.');
    const chunks=s.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[+\-*/^()]|\S/g)||[];
    if(chunks.length>120)throw Error('That expression is too long.');
    const deg=config.degrees?Math.PI/180:1;
    const fn={
      sin:x=>Math.sin(x*deg),cos:x=>Math.cos(x*deg),tan:x=>Math.abs(Math.cos(x*deg))<1e-12?NaN:Math.tan(x*deg),
      asin:x=>Math.asin(x)/deg,acos:x=>Math.acos(x)/deg,atan:x=>Math.atan(x)/deg,
      sqrt:Math.sqrt,cbrt:Math.cbrt,abs:Math.abs,log:Math.log10,ln:Math.log,exp:Math.exp,
      floor:Math.floor,ceil:Math.ceil,round:Math.round
    };
    let i=0;
    const ch=()=>chunks[i];
    const take=t=>ch()===t?(i++,true):false;
    const number=t=>typeof t==='string'&&/^(?:\d|\.\d)/.test(t);
    const implicit=t=>t==='('||t==='x'||t==='pi'||t==='e'||own(fn,t);
    function atom(){
      if(take('(')){const inner=add(); if(!take(')'))throw Error('Close the parenthesis.');return inner;}
      const t=chunks[i++];
      if(number(t)){const v=Number(t);return ()=>v;}
      if(t==='pi')return ()=>Math.PI;
      if(t==='e')return ()=>Math.E;
      if(t==='x'){if(!config.variable)throw Error('Use x in the equation grapher.');return x=>x;}
      if(own(fn,t)){
        if(!take('('))throw Error('Write functions with parentheses, like sin(x).');
        const arg=add();if(!take(')'))throw Error('Close the function parenthesis.');
        return x=>fn[t](arg(x));
      }
      throw Error(t ? 'Unknown symbol: '+t : 'The expression is incomplete.');
    }
    function power(){
      const a=atom();if(!take('^'))return a;
      const b=unary();return x=>a(x)**b(x);
    }
    function unary(){
      if(take('+'))return unary();
      if(take('-')){const f=unary();return x=>-f(x);}
      return power();
    }
    function mul(){
      let v=unary();
      while(ch()==='*'||ch()==='/'||implicit(ch())){
        const op=implicit(ch())?'*':chunks[i++], left=v,right=unary();
        v=op==='*'?x=>left(x)*right(x):x=>left(x)/right(x);
      }
      return v;
    }
    function add(){
      let v=mul();
      while(ch()==='+'||ch()==='-'){
        const op=chunks[i++],left=v,right=mul();
        v=op==='+'?x=>left(x)+right(x):x=>left(x)-right(x);
      }
      return v;
    }
    const f=add();if(i!==chunks.length)throw Error('Unexpected symbol: '+ch());
    return f;
  }

  // Node tests export only the pure calculation layer; never expose an evaluator globally.
  if(typeof module==='object'&&module.exports){module.exports={compile,convert,gpa,targetScore};}
  if(typeof document==='undefined')return;
  const q=id=>document.getElementById(id);
  const root=q('study-math');if(!root)return;
  const nf=new Intl.NumberFormat('en-US',{maximumSignificantDigits:11});
  const fmt=n=>!Number.isFinite(n)?'undefined':n!==0&&(Math.abs(n)<.000001||Math.abs(n)>1e11)?n.toExponential(6):nf.format(Object.is(n,-0)?0:n);
  const out=(id,s,error=false)=>{const node=q(id);node.textContent=s;node.dataset.error=String(error);};
  const safe=(id,work)=>{try{work();}catch(e){out(id,e.message||'Check the values and try again.',true);}};
  function tag(name,props={},value=''){
    const el=document.createElement(name);
    for(const [k,v] of Object.entries(props)){if(k==='className')el.className=v;else el.setAttribute(k,v);}
    if(value)el.textContent=value;return el;
  }
  const rows=q('am-rows'),gpaForm=q('am-gpa'),addCourse=q('am-course');
  function numberRows(){
    const list=[...rows.children];list.forEach((row,i)=>{
      for(const [sel,label] of [['select','Course '+(i+1)+' grade'],['input','Course '+(i+1)+' credits'],['button','Remove course '+(i+1)]])row.querySelector(sel).setAttribute('aria-label',label);
      row.querySelector('button').disabled=list.length<=1;
    });
    addCourse.disabled=list.length>=24;
  }
  function renderGpa(silent=false){
    if(silent&&![...rows.querySelectorAll('select')].some(node=>node.value)){out('am-gpa-out','');return;}
    safe('am-gpa-out',()=>{
      const valid=[...rows.children].filter(row=>row.querySelector('select').value).map(row=>[row.querySelector('select').value,row.querySelector('input').valueAsNumber]);
      const result=gpa(valid);
      out('am-gpa-out',result.value.toFixed(2)+' / 4.00 · '+fmt(result.credits)+' graded credits');
    });
  }
  function newCourse(focus=false){
    if(rows.children.length>=24)return;
    const div=tag('div',{className:'am-course-row'}),ld=tag('label',{},'Grade'),lc=tag('label',{},'Credits');
    const select=tag('select'),credits=tag('input',{type:'number',min:'0.01',max:'99',step:'any',value:'1',required:''});
    select.append(tag('option',{value:''},'Choose grade'));
    for(const grade of Object.keys(L))select.append(tag('option',{value:grade},grade));
    const remove=tag('button',{type:'button'},'Remove');
    remove.onclick=()=>{const next=div.nextElementSibling||div.previousElementSibling;div.remove();numberRows();renderGpa(true);next?.querySelector('select')?.focus();};
    ld.append(select);lc.append(credits);div.append(ld,lc,remove);rows.append(div);numberRows();
    if(focus)select.focus();
  }
  newCourse();newCourse();addCourse.onclick=()=>newCourse(true);
  gpaForm.addEventListener('submit',e=>{e.preventDefault();renderGpa();});

  q('am-grade').addEventListener('submit',e=>{
    e.preventDefault();
    safe('am-grade-out',()=>{
      const field=n=>e.currentTarget.elements.namedItem(n).valueAsNumber;
      const needed=targetScore(field('current'),field('target'),field('weight'));
      if(needed<=1e-8)out('am-grade-out','Your target is reachable even with 0% on this final.');
      else if(needed>100+1e-8)out('am-grade-out','Your target would require '+fmt(needed)+'% on this final, above 100%.');
      else out('am-grade-out','You need at least '+fmt(Math.ceil((needed-1e-9)*100)/100)+'% on the final.');
    });
  });

  q('am-calc').addEventListener('submit',e=>{
    e.preventDefault();safe('am-calc-out',()=>{
      const result=compile(q('am-expression').value,{degrees:q('am-angle').value==='degrees'})();
      if(!Number.isFinite(result))throw Error('No finite real-number result.');
      out('am-calc-out','= '+fmt(result));
    });
  });
  root.querySelectorAll('[data-expr]').forEach(b=>b.onclick=()=>{
    q('am-expression').value=b.dataset.expr;
    q('am-angle').value='radians';
    q('am-calc').requestSubmit();
  });

  const cat=q('am-category'),from=q('am-from'),to=q('am-to');
  function convertForm(){
    safe('am-convert-out',()=>{
      const value=q('am-value').valueAsNumber,result=convert(cat.value,value,from.value,to.value);
      if(!Number.isFinite(result))throw Error('That conversion is too large.');
      out('am-convert-out',fmt(value)+' '+from.value+' = '+fmt(result)+' '+to.value);
    });
  }
  for(const kind of Object.keys(units))cat.append(tag('option',{value:kind},kind));
  function setUnits(){
    const choices=Object.keys(units[cat.value]);
    for(const select of [from,to])select.replaceChildren(...choices.map(unit=>tag('option',{value:unit},unit)));
    to.selectedIndex=1;convertForm();
  }
  cat.onchange=setUnits;from.onchange=convertForm;to.onchange=convertForm;setUnits();
  q('am-swap').onclick=()=>{[from.value,to.value]=[to.value,from.value];convertForm();};
  q('am-convert').onsubmit=e=>{e.preventDefault();convertForm();};

  const canvas=q('am-canvas'),colors=['#9af7d2','#c8aeff'];
  const sample=(f,x)=>{try{return f(x);}catch{return NaN;}};
  function drawGraph(){
    safe('am-graph-out',()=>{
      const range=q('am-range').valueAsNumber;
      if(!Number.isInteger(range)||range<1||range>100)throw Error('Set a graph range from 1 to 100.');
      const first=q('am-f1').value.trim(),second=q('am-f2').value.trim();
      const functions=[first,second].filter(Boolean).map(s=>compile(s,{variable:true}));
      if(!first||!functions.length)throw Error('Enter a first function to plot.');
      const W=600,H=350,ctx=canvas.getContext('2d');
      if(!ctx)throw Error('This browser cannot draw the graph.');
      const tx=x=>W*(x/range+1)/2,ty=y=>H*(1-y/range)/2;
      ctx.fillStyle='#0a0d18';ctx.fillRect(0,0,W,H);
      const step=range>12?Math.ceil(range/6):range<4?1:2;
      ctx.font='12px system-ui,sans-serif';
      for(let v=-Math.floor(range/step)*step;v<=range;v+=step){
        ctx.strokeStyle=v===0?'#7884aa':'#292e47';ctx.lineWidth=v===0?1.35:1;ctx.beginPath();
        ctx.moveTo(tx(v),0);ctx.lineTo(tx(v),H);ctx.moveTo(0,ty(v));ctx.lineTo(W,ty(v));ctx.stroke();
        ctx.fillStyle='#adb7d9';if(v!==0){ctx.fillText(String(v),Math.min(W-18,Math.max(3,tx(v)+4)),ty(0)+15);ctx.fillText(String(v),tx(0)+4,Math.min(H-3,Math.max(12,ty(v)-4)));}
      }
      let drawn=0;
      functions.forEach((f,i)=>{
        ctx.strokeStyle=colors[i];ctx.lineWidth=2.35;ctx.beginPath();
        let prev=NaN;
        for(let px=0;px<=W*2;px++){
          const x=(px/W-1)*range,y=sample(f,x),py=ty(y);
          if(!Number.isFinite(py)||Math.abs(py)>H*4){prev=NaN;continue;}
          if(!Number.isFinite(prev)||Math.abs(py-prev)>H*.68)ctx.moveTo(px/2,py);
          else {ctx.lineTo(px/2,py);if(py>=0&&py<=H)drawn++;}
          prev=py;
        }
        ctx.stroke();
      });
      const grid=tag('table'),head=tag('thead'),header=tag('tr'),body=tag('tbody');
      ['x',...functions.map((_,i)=>'y'+(i+1))].forEach(n=>header.append(tag('th',{scope:'col'},n)));head.append(header);grid.append(head,body);
      for(const x of [-range,-range/2,0,range/2,range]){
        const row=tag('tr');row.append(tag('th',{scope:'row'},fmt(x)));
        functions.forEach(f=>row.append(tag('td',{},fmt(sample(f,x)))));body.append(row);
      }
      q('am-points').replaceChildren(grid);
      out('am-graph-out',drawn?('Showing '+functions.length+' '+(functions.length===1?'function':'functions')+' from −'+range+' to +'+range+' on both axes.'):'No visible points in this window. Try a larger range.',!drawn);
    });
  }
  q('am-graph').onsubmit=e=>{e.preventDefault();drawGraph();};
  q('am-zoom').onclick=()=>{q('am-range').value=String(Math.max(1,Math.ceil((q('am-range').valueAsNumber||10)/2)));drawGraph();};
  q('am-reset').onclick=()=>{q('am-range').value='10';drawGraph();};
  drawGraph();
})();
