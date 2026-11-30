"""Reduce an OSM API bbox XML download to anonymous, local-metre scenery inputs."""
import json
import math
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
school=json.loads((ROOT/'src/components/campus-data.json').read_text())
origin=school['origin']
bounds=(-355,-362,415,362)
front=(-110,-250,115,-212)
def rectangle(b):
    x,z,X,Z=b
    return [(x,z),(X,z),(X,Z),(x,Z)]
def inside(p,poly):
    x,z=p;hit=False
    for a,b in zip(poly,poly[1:]+poly[:1]):
        if (a[1]>z)!=(b[1]>z) and x<a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]):hit=not hit
    return hit
def cross(p,q):return p[0]*q[1]-p[1]*q[0]
def intersections(a,b,poly):
    u=(b[0]-a[0],b[1]-a[1]);cuts=[]
    for c,d in zip(poly,poly[1:]+poly[:1]):
        v=(d[0]-c[0],d[1]-c[1]);delta=(c[0]-a[0],c[1]-a[1]);den=cross(u,v)
        if abs(den)<1e-9:continue
        t=cross(delta,v)/den;s=cross(delta,u)/den
        if 0<t<1 and 0<=s<=1:cuts.append(t)
    return cuts
campus=school['boundary']
def clip(points):
    fragments=[]
    for a,b in zip(points,points[1:]):
        cuts=sorted({0,1,*intersections(a,b,campus),*intersections(a,b,rectangle(front)),*intersections(a,b,rectangle(bounds))})
        point=lambda t:[round(a[0]+(b[0]-a[0])*t,2),round(a[1]+(b[1]-a[1])*t,2)]
        for lo,hi in zip(cuts,cuts[1:]):
            mid=point((lo+hi)/2)
            if not inside(mid,rectangle(bounds)) or inside(mid,campus) or inside(mid,rectangle(front)):continue
            start,end=point(lo),point(hi)
            if start==end:continue
            if fragments and fragments[-1][-1]==start:fragments[-1].append(end)
            else:fragments.append([start,end])
    return fragments
raw=ET.parse(sys.argv[1]).getroot()
nodes={n.get('id'):[round((float(n.get('lon'))-origin['lon'])*111320*math.cos(math.radians(origin['lat'])),2),
                     round((origin['lat']-float(n.get('lat')))*111320,2)] for n in raw.findall('node')}
known={f['id'] for f in school['features']}
roads=[];buildings=[];land=[];rivers=[]
for way in raw.findall('way'):
    tags={t.get('k'):t.get('v') for t in way.findall('tag')}
    id=int(way.get('id'));points=[nodes[n.get('ref')] for n in way.findall('nd')]
    kind=tags.get('landuse') or tags.get('natural') or tags.get('leisure')
    if kind in ['residential','cemetery','wood','grassland','park','pitch'] and points[0]==points[-1]:
        land.append({'id':id,'cover':kind,'points':points[:-1]})
    if tags.get('waterway')=='river':
        segments=clip(points)
        if segments:rivers.append({'id':id,'paths':segments})
    if 'building' in tags and id not in known and len(points)>3 and points[0]==points[-1]:
        footprint=points[:-1]
        if any(not inside(p,rectangle(bounds)) or inside(p,campus) for p in footprint):continue
        if any(intersections(a,b,campus) for a,b in zip(points,points[1:])):continue
        if any(inside(p,footprint) for p in campus):continue
        levels=tags.get('building:levels','')
        buildings.append({'id':id,'building':tags['building'],'levels':int(levels) if levels.isdigit() else None,'points':footprint})
    if tags.get('highway') in ['primary','primary_link','tertiary','residential','unclassified','service','footway','cycleway','path','steps']:
        segments=clip(points)
        if segments:roads.append({'id':id,'highway':tags['highway'],'oneway':tags.get('oneway')=='yes','paths':segments})
data={'source':'https://api.openstreetmap.org/api/0.6/map?bbox=100.2920,5.3999,100.2992,5.4065',
      'retrieved':'2026-11-30','attribution':'© OpenStreetMap contributors, ODbL','origin':origin,
      'bounds':bounds,'buildings':buildings,'roads':roads,'land':land,'rivers':rivers}
(ROOT/'data/air-itam-setting.json').write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False)+'\n')
print(len(buildings),'external footprints,',len(roads),'street and path ways')
