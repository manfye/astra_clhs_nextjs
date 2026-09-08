"""Mesh-based paint markings survive Blender renders and glTF export."""
use(surfaces)
paint=mat('Pitch / chalk white paint',(.76,.77,.66),.94)
def stripe(name,a,b,width=.105):
 dx,dz=b[0]-a[0],b[1]-a[1];length=math.hypot(dx,dz)
 return box(name,length,.003,width,(a[0]+b[0])/2,.537,(a[1]+b[1])/2,paint,angle=math.atan2(dz,dx))
for a,b in [((-45,-197),(59,-197)),((59,-197),(59,-131)),((59,-131),(-45,-131)),((-45,-131),(-45,-197)),((7,-197),(7,-131))]:stripe('Pitch painted boundary and halfway',a,b)
for end,side in [(-45,1),(59,-1)]:
 for depth,halfwidth in [(16.5,20.16),(5.5,9.16)]:
  points=[(end,-164-halfwidth),(end+side*depth,-164-halfwidth),(end+side*depth,-164+halfwidth),(end,-164+halfwidth)]
  for a,b in zip(points,points[1:]):stripe('Pitch painted penalty and goal area',a,b)
 sphere('Penalty spot',end+side*11,.54,-164,(.13,.002,.13),paint)
verts=[];faces=[]
for i in range(193):
 a=i*math.tau/192
 for r in [9.10,9.20]:verts.append(xyz(7+r*math.cos(a),.54,-164+r*math.sin(a)))
for i in range(192):k=i*2;faces.append((k,k+1,k+3,k+2))
mesh('Pitch painted centre circle',verts,faces,paint)
sphere('Pitch centre spot',7,.54,-164,(.13,.002,.13),paint)
