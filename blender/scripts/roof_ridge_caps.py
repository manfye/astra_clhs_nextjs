"""Continuous overlapping ceramic ridge barrels, replacing isolated wire arches."""
for ob in scene.objects:
 if ob.name.startswith('Ceramic overlapping ridge cap'):ob.hide_render=True;ob.hide_set(True)
capmat=bpy.data.materials['Roof / fired clay tone 2']
for index,(x,z,w,d,h) in enumerate([(7,-71,26,47,12.3),(-25,-43,39,11,12.3),(40,-42,44,12,12.3),(3,-15,124,11,8.5),(-37,16,50,9,8.5)]):
 ww,dd,rot=(d,w,math.pi/2) if w>d else (w,d,0);use(surfaces,(x,z),rot);rise=min(ww*.24,3.4);count=math.ceil(dd/.48);step=dd/count;verts=[];faces=[]
 for i in range(count):
  start=-dd/2+i*step;end=min(dd/2,start+step+.065);base=len(verts)
  for zz in [start,end]:
   for j in range(13):
    a=j*math.pi/12;xx=.225*math.cos(a);yy=h+rise+.027+.105*math.sin(a)+(.012 if zz==end else 0)
    verts.append(xyz(xx,yy,zz))
  for j in range(12):faces.append((base+j,base+j+1,base+j+14,base+j+13))
 ob=mesh('Overlapping ridge barrels / section '+str(index+1),verts,faces,capmat)
 for poly in ob.data.polygons:poly.use_smooth=True
 mod=ob.modifiers.new('Fired clay cap thickness','SOLIDIFY');mod.thickness=.015
 ob['cap_count']=count
