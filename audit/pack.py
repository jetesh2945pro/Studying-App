"""Pack the local preview without native installers or network model weights."""
from pathlib import Path
import re,json,base64
root=Path('dist')
assets={}
def uri(name):
 p=root/name
 if not p.exists():return name
 return 'data:'+('font/ttf' if name.endswith('.ttf') else 'image/svg+xml')+';base64,'+base64.b64encode(p.read_bytes()).decode()
# Keep every archived style in source. Only package styles actually linked
# by the preview. Old studies embed two more copies of the same large SVG.
pages=''.join(p.read_text() for p in root.glob('*.html'))
for p in sorted(root.rglob('*')):
 if p.name.startswith(('theme-home.','theme-study.')) and p.name not in pages:continue
 if p.name=='field.svg':continue
 if p.suffix not in ['.html','.css','.svg','.js','.mjs'] or p.name in ['404.html','preview-tests.html','spotify.js'] or 'vendor' in p.parts:continue
 name=p.relative_to(root).as_posix()
 s=p.read_text()
 if p.suffix=='.css':
  s=re.sub(r'''url\(["']?(?:\./)?([\w./-]+\.(?:svg|ttf))["']?\)''',lambda m:'url("'+uri(m[1])+'")',s)
 if name=='fieldnote-motion/main.js':s=re.sub('/fieldnote-motion/fey-[a-z0-9-]+.svg',lambda m:uri(m[0][1:]),s)
 if p.suffix=='.js' and 'fieldnote-motion' not in name:
  s=s.replace("import('./pdfjs/pdf.min.mjs')","import(window.previewAsset('pdfjs/pdf.min.mjs'))")
  s=re.sub(r"new URL\('(?:\./)?pdfjs/pdf.worker.min.mjs',(?:document.baseURI|import.meta.url)\).href","window.previewAsset('pdfjs/pdf.worker.min.mjs')",s)
  s=s.replace("location.replace(pages[k][1])","location.replace('?fn='+pages[k][1])")
  s=s.replace("location.href='index.html?q='","location.href='?fn=index.html&q='")
  s=re.sub(r"(location\.(?:assign\(|replace\(|href=)')((?:index|study)\.html)",r"\1?fn=\2",s)
 assets[name]=s
runtime=r"""
const params=new URLSearchParams(location.search),page=params.get('fn'),urls=new Map();
window.previewAsset=src=>{
 const key=src.split('?')[0].replace(/^\.?\//,'');
 if(!Object.hasOwn(files,key)||key.endsWith('.html'))return src;
 if(!urls.has(key))urls.set(key,URL.createObjectURL(new Blob([files[key]],{type:key.endsWith('js')?'text/javascript':key.endsWith('css')?'text/css':'image/svg+xml'})));
 return urls.get(key)
};
const source=files[['study.html','whiteboard.html','motion-studio.html'].includes(page)?page:'index.html'];
const html=source.replace(/(href|src)="([^"]+)"/g,(_,attr,url)=>attr+'="'+window.previewAsset(url)+'"');
document.open();
document.addEventListener('click',e=>{
 const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||a.hasAttribute('download'))return;
 const h=a.getAttribute('href');
 if(!/^(?:\.\/|\/|(?:index|study|motion-studio|whiteboard)\.html|\/study)(?:[?#]|$)/.test(h))return;
 e.preventDefault();
 const [path,hash]=h.split('#'),[name,query]=path.split('?'),dest=['./','/'].includes(name)?'index.html':name==='/study'?'study.html':name;
 location.href='?fn='+dest+(query?'&'+query:'')+(hash?'#'+hash:'');
});
document.write(html);document.close();
"""
Path('Fieldnote-Graphite.html').write_text('<!doctype html><meta charset="utf-8"><title>Study App</title><script>(()=>{const files='+json.dumps(assets,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')+';\n'+runtime+'})();</script>')