// The downloadable preview runs from a single file. The deployed pages stay separate.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
const root=new URL('../dist/',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const pages=['index.html','study.html','whiteboard.html','motion-studio.html'];
const data={}, assets=new Set(['fieldnote-desk.js','fieldnote-mat.js','fieldnote-pile.js','fieldnote-pile.css','fieldnote-desk.css']);
for(const p of pages){
 data[p]=read(p);
 for(const m of data[p].matchAll(/(?:href|src)="\/?([a-z0-9./-]+\.(?:js|css|svg))(?:\?[^"]*)?"/gi))assets.add(m[1]);
}
const uri=p=>'data:'+(p.endsWith('.ttf')?'font/ttf':'image/svg+xml')+';base64,'+readFileSync(new URL(p,root)).toString('base64');
for(const p of assets){
 let s=read(p);
 if(p.endsWith('.css'))s=s.replace(/url\(["']?(?:\.\/)?([\w./-]+\.(?:svg|ttf))["']?\)/g,(_,f)=>'url("'+uri(f)+'")');
 if(p==='fieldnote-motion/main.js')s=s.replace(/\/fieldnote-motion\/fey-[\w-]+\.svg/g,path=>uri(path.slice(1)));
 if(p==='fieldnote-desk.js')s=s.replace('fetch(new URL("./fieldnote-geo/land-110m.json",document.baseURI))','Promise.resolve(new Response('+JSON.stringify(read('fieldnote-geo/land-110m.json'))+'))');
 if(p==='fieldnote-diary.js')s=s.replace('el[attr]=url','el[attr]=window.previewAsset(url)').replace("location.href='study.html#focus-reviews'","location.href='?fn=study.html#focus-reviews'");
 if(p==='fieldnote-syllabus.js')s=s.replace('location.replace(pages[k][1])','location.replace("?fn="+pages[k][1])').replace('&&!location.search','&&!new URLSearchParams(location.search).has("q")');
 if(p==='fieldnote-reader.js')s=s.replaceAll("location.href='index.html#focus'","location.href='?fn=index.html#focus'");
 if(p==='fieldnote-profile.js')s=s.replace("location.replace('index.html')","location.replace('?fn=index.html')");
 data[p]=s;
}
function start(files){
 const params=new URLSearchParams(location.search),page=params.get('fn')||'index.html';
 const urls=new Map();
 window.previewAsset=src=>{
  const key=src.split('?')[0].replace(/^\//,'');
  if(!Object.hasOwn(files,key))return src;
  if(!urls.has(key))urls.set(key,URL.createObjectURL(new Blob([files[key]],{type:key.endsWith('.js')?'text/javascript':key.endsWith('.css')?'text/css':'image/svg+xml'})));
  return urls.get(key);
 };
 const source=['index.html','study.html','whiteboard.html','motion-studio.html'].includes(page)?files[page]:files['index.html'];
 const html=source.replace(/(href|src)="([^"]+)"/g,(_,attr,url)=>attr+'="'+window.previewAsset(url)+'"');
 document.open();
 document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||a.hasAttribute('download'))return;
  const h=a.getAttribute('href');
  if(!/^(?:\.\/|\/|(?:index|study|motion-studio|whiteboard)\.html|\/study)(?:[?#]|$)/.test(h))return;
  e.preventDefault();
  const parts=h.split('#'),base=parts[0].split('?'),dest=['./','/'].includes(base[0])?'index.html':base[0]==='/study'?'study.html':base[0];
  location.href='?fn='+dest+(base[1]?'&'+base[1]:'')+(parts[1]?'#'+parts[1]:'');
 });
 document.write(html);document.close();
}
const packed=JSON.stringify(data).replaceAll('<','\\u003c');
const out='<!doctype html><meta charset="utf-8"><title>Fieldnote preview</title><script>('+start.toString()+')('+packed+')</script>';
writeFileSync(new URL('../Fieldnote-preview.html',import.meta.url),out);
