#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/build-study.mjs
node scripts/build-themes.mjs
python3 scripts/optimize-field.py
node scripts/grade-tests.cjs
node scripts/coach-tests.cjs
node scripts/exam-tests.cjs
node scripts/today-tests.cjs
node scripts/memory-tests.cjs
node scripts/next-action-tests.cjs
node scripts/diary-tests.cjs
node scripts/globe-tests.cjs
node scripts/study-loop-tests.cjs
node scripts/backup-tests.cjs
node scripts/course-tests.cjs
for f in dist/*.js scripts/*.mjs; do node --check "$f"; done
python3 - <<'PY'
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
class Page(HTMLParser):
 def __init__(self): super().__init__();self.ids=set();self.refs=[];self.labels=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if 'id' in a:
   assert a['id'] not in self.ids, ('Duplicate id', a['id'])
   self.ids.add(a['id'])
  for k in ('href','src'):
   if k in a:self.refs.append(a[k])
  if tag=='label' and 'for' in a:self.labels.append(a['for'])
folder=Path('dist')
parsed={}
for f in ('index.html','study.html'):
 parser=Page();parser.feed((folder/f).read_text());parsed[f]=parser
for f,p in parsed.items():
 for ref in p.refs:
  u=urlsplit(ref)
  if u.scheme or u.netloc:continue
  target='index.html' if u.path in ('./','/') else u.path or f
  assert (folder/target).is_file(),(f,target)
  if u.fragment and target in parsed:assert u.fragment in parsed[target].ids,(f,ref)
 for label in p.labels:assert label in p.ids,(f,label)
print('Both pages: unique IDs, local navigation, label targets, and assets checked.')
PY
git diff --check
