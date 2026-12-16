"""Compact the many sampled points of Aster's decorative SVG.
The tolerance is 0.14 SVG units at its native 650px width.
"""
from pathlib import Path
import math
import re
root = Path(__file__).resolve().parents[1]
source = (root/'art/field-master.svg').read_text()
def distance(p, a, b):
    dx, dy = b[0]-a[0], b[1]-a[1]
    length = dx*dx+dy*dy
    t = 0 if not length else max(0, min(1, ((p[0]-a[0])*dx+(p[1]-a[1])*dy)/length))
    return math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)
def simplify(points):
    keep = {0,len(points)-1}
    stack = [(0,len(points)-1)]
    while stack:
        a,b = stack.pop()
        found, high = None, .14
        for i in range(a+1,b):
            dist = distance(points[i],points[a],points[b])
            if dist > high:
                found, high = i, dist
        if found is not None:
            keep.add(found)
            stack.extend([(a,found),(found,b)])
    return sorted(keep)
def handle(match):
    raw = match[1].split()
    pts = [tuple(map(float, xy.split(','))) for xy in raw]
    ids = simplify(pts)
    if len(ids)>2 and pts[-1]==pts[0]:
        ids.pop() # Closure encodes the final duplicate.
    return 'd="M'+' '.join(raw[i] for i in ids)+'Z"'
out = re.sub(r'd="M(-?\d+\.\d,-?\d+\.\d(?: -?\d+\.\d,-?\d+\.\d){40,})Z"', handle, source)
assert len(out)<len(source)
(root/'dist/field.svg').write_text(out)
print(f'Orbital SVG: {len(source):,} → {len(out):,} bytes.')
