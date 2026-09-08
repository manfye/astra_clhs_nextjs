"""Additional photo-inspired clock, raised lettering and potted shrubs.
Executed in the exterior builder's existing geometry helper context.
"""
use(exterior)
old=bpy.data.objects['Campus part 00413'];old.hide_render=True;old.hide_set(True)
clockwhite=mat('Clock / ivory enamel',(.79,.77,.68),.34)
clockbronze=mat('Clock / aged copper rim',(.24,.105,.048),.34,.72)
clockdark=mat('Clock / dark bronze hands and numerals',(.025,.031,.026),.43,.28)
def vertical_ring(name,r,x,h,z,material,thickness):
 return tube(name,[(x+r*math.sin(a*math.tau/128),h+r*math.cos(a*math.tau/128),z) for a in range(129)],thickness,material)
# Layered dial and raised rim, with actual Roman numerals and hands.
verts=[xyz(7,18.5,-107.94)]+[xyz(7+1.205*math.sin(a*math.tau/128),18.5+1.205*math.cos(a*math.tau/128),-107.94) for a in range(128)]
mesh('Clock enamel dial',verts,[(0,a+1,(a+1)%128+1) for a in range(128)],clockwhite)
vertical_ring('Clock copper bezel',1.235,7,18.5,-107.98,clockbronze,.056)
vertical_ring('Clock inner rim',1.115,7,18.5,-107.99,clockbronze,.016)
for i in range(60):
 a=i*math.tau/60;r0=1.055 if i%5 else 1.025
 tube('Clock minute graduation',[(7+r0*math.sin(a),18.5+r0*math.cos(a),-108),(7+1.09*math.sin(a),18.5+1.09*math.cos(a),-108)],.006 if i%5 else .011,clockdark)
font=bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Times New Roman.ttf')
for i,roman in enumerate(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']):
 a=i*math.tau/12
 ob=text('Clock Roman numeral '+roman,roman,7+.875*math.sin(a),18.5+.875*math.cos(a)-.06,-108.015,.175,clockdark,math.pi);ob.data.font=font;ob.data.extrude=.002
for name,angle,length,width in [('Hour',-math.pi/3,.57,.04),('Minute',math.pi/6,.86,.025)]:
 tube('Clock '+name+' hand',[(7,18.5,-108.04),(7+length*math.sin(angle),18.5+length*math.cos(angle),-108.04)],width,clockdark)
sphere('Clock central boss',7,18.5,-108.06,(.065,.025,.065),clockbronze)
# Replace flat sign-image squares with raised individual Chinese characters.
for ob in list(scene.objects):
 if ob.type!='MESH' or len(ob.data.polygons)!=2:continue
 center=sum((ob.matrix_world@Vector(p) for p in ob.bound_box),Vector())/8
 if abs(center.x-7)<.1 and 107.85<center.y<108 and 8<center.z<15:
  ob.hide_render=True;ob.hide_set(True)
chinese=bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Arial Unicode.ttf')
for i,char in enumerate('鍾靈中學'):
 ob=text('Raised school character '+char,char,7,13.7-i*1.8,-107.78,1.04,clockdark,math.pi);ob.data.font=chinese;ob.data.extrude=.022;ob.data.bevel_depth=.003
# Replace the six obvious sphere topiaries with leaf geometry and real pot rims.
for ob in list(scene.objects):
 if ob.type!='MESH' or ob.hide_render:continue
 points=[ob.matrix_world@Vector(p) for p in ob.bound_box];low=[min(v[a] for v in points) for a in range(3)];high=[max(v[a] for v in points) for a in range(3)]
 if 108.55<low[1]<108.65 and 109.55<high[1]<109.65 and .85<low[2]<.95 and 1.85<high[2]<1.95:
  ob.hide_render=True;ob.hide_set(True)
leafmesh=bpy.data.meshes['Tropical canopy / 3600 folded leaves']
soil=mat('Planter / dark potting soil',(.048,.032,.018),.98)
for x in [-9,-5,-1,15,19,23]:
 ob=bpy.data.objects.new('Leafy entrance topiary',leafmesh);exterior.objects.link(ob);ob.location=xyz(x,1.5,-109.1);ob.scale=(.35,.35,.65)
 tube('Topiary woody stem',[(x,.9,-109.1),(x,1.4,-109.1)],.037,bark)
 ring('Terracotta rolled pot rim',.365,.935,x,-109.1,wood,.036)
 sphere('Visible planter soil',x,.92,-109.1,(.325,.022,.325),soil)
