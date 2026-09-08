"""Original unbranded basketball prop: recessed panel channels and baked pebble normals."""
import bpy, math, json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/game/basketball';OUT.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.device='CPU'
bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=.12)
ball=bpy.context.object;ball.name='Basketball / recessed rubber panels'
attr=ball.data.attributes.new('panel_channel','FLOAT','POINT')
for v in ball.data.vertices:
 n=v.co.normalized();d=min(abs(n.x),abs(n.z),abs(n.y-.58*(n.x*n.x-n.z*n.z)))
 groove=math.exp(-(d/.023)**4);attr.data[v.index].value=groove
for p in ball.data.polygons:p.use_smooth=True
mat=bpy.data.materials.new('Basketball / pebbled orange rubber');mat.use_nodes=True;ball.data.materials.append(mat)
nt=mat.node_tree;n=nt.nodes;l=nt.links;bs=n.get('Principled BSDF')
coord=n.new('ShaderNodeTexCoord');vector=n.new('ShaderNodeVectorMath');vector.operation='MULTIPLY_ADD';vector.inputs[1].default_value=(2,2,2);vector.inputs[2].default_value=(-1,-1,-1);l.new(coord.outputs['Generated'],vector.inputs[0]);sep=n.new('ShaderNodeSeparateXYZ');l.new(vector.outputs[0],sep.inputs[0])
def mathnode(op,a,b=None):
 node=n.new('ShaderNodeMath');node.operation=op
 for i,value in enumerate([a,b]):
  if value is None:continue
  if isinstance(value,(int,float)):node.inputs[i].default_value=value
  else:l.new(value,node.inputs[i])
 return node.outputs[0]
x,y,z=[sep.outputs[k] for k in ['X','Y','Z']]
d=mathnode('MINIMUM',mathnode('ABSOLUTE',x),mathnode('ABSOLUTE',z));curve=mathnode('ABSOLUTE',mathnode('SUBTRACT',y,mathnode('MULTIPLY',.58,mathnode('SUBTRACT',mathnode('MULTIPLY',x,x),mathnode('MULTIPLY',z,z)))))
d=mathnode('MINIMUM',d,curve)
r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.009;r.color_ramp.elements[0].color=(.008,.006,.004,1);r.color_ramp.elements[1].position=.024;r.color_ramp.elements[1].color=(.30,.068,.013,1);l.new(d,r.inputs[0]);l.new(r.outputs['Color'],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.78
channel=n.new('ShaderNodeMapRange');channel.clamp=True;channel.inputs['From Min'].default_value=.005;channel.inputs['From Max'].default_value=.028;l.new(d,channel.inputs['Value'])
coord=n.new('ShaderNodeTexCoord');vor=n.new('ShaderNodeTexVoronoi');vor.inputs['Scale'].default_value=180;l.new(coord.outputs['Generated'],vor.inputs['Vector'])
pebble=n.new('ShaderNodeValToRGB');pebble.color_ramp.elements[0].position=.10;pebble.color_ramp.elements[0].color=(1,1,1,1);pebble.color_ramp.elements[1].position=.52;pebble.color_ramp.elements[1].color=(0,0,0,1);l.new(vor.outputs['Distance'],pebble.inputs[0])
bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.65;bump.inputs['Distance'].default_value=.0012;l.new(mathnode('ADD',channel.outputs[0],mathnode('MULTIPLY',pebble.outputs[0],.23)),bump.inputs['Height']);l.new(bump.outputs['Normal'],bs.inputs['Normal'])
# Bake standard glTF maps with the sphere's own UVs; all images are packed.
bpy.context.view_layer.objects.active=ball;ball.select_set(True)
images={}
for channel,size in [('base',1024),('normal',1024)]:
 image=bpy.data.images.new('Basketball '+channel,width=size,height=size,alpha=False);image.colorspace_settings.name='sRGB' if channel=='base' else 'Non-Color'
 node=n.new('ShaderNodeTexImage');node.image=image;n.active=node;scene.render.bake.margin=16
 if channel=='base':bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR'})
 else:bpy.ops.object.bake(type='NORMAL',normal_space='TANGENT')
 image.filepath_raw=str(OUT/(channel+'.png'));image.file_format='PNG';image.save();image.pack();images[channel]=image
# Replace procedural graph with equivalent baked, portable material.
for node in list(n):
 if node.type not in {'BSDF_PRINCIPLED','OUTPUT_MATERIAL'}:n.remove(node)
tex=n.new('ShaderNodeTexImage');tex.image=images['base'];l.new(tex.outputs['Color'],bs.inputs['Base Color'])
tex=n.new('ShaderNodeTexImage');tex.image=images['normal'];normal=n.new('ShaderNodeNormalMap');l.new(tex.outputs['Color'],normal.inputs['Color']);l.new(normal.outputs['Normal'],bs.inputs['Normal'])
# Small inset inflation valve; deliberately unbranded.
bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.0027,depth=.0005,location=(0,.1196,0),rotation=(math.pi/2,0,0));valve=bpy.context.object;valve.name='Basketball / inflation valve'
m=bpy.data.materials.new('Basketball / valve rubber');m.diffuse_color=(.025,.022,.019,1);m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.025,.022,.019,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.9;valve.data.materials.append(m)
for o in [ball,valve]:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'basketball-game.glb'),export_format='GLB',use_selection=True,export_yup=True)
# Studio scene for close inspection; exported asset contains only prop meshes.
world=bpy.data.worlds.new('Soft studio');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.28,.32,1);world.node_tree.nodes['Background'].inputs[1].default_value=.45
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.121));floor=bpy.context.object;floor.name='Studio floor';m=bpy.data.materials.new('Studio neutral');m.diffuse_color=(.13,.15,.16,1);floor.data.materials.append(m)
for pos,power,size in [((.4,-.4,.6),10,.5),((-.4,.2,.3),5,.4)]:
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(.32,-.46,.25));camera=bpy.context.object;camera.rotation_euler=(-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.lens=62;scene.camera=camera
scene.render.resolution_x=900;scene.render.resolution_y=750;scene.render.resolution_percentage=100;scene.cycles.samples=48
scene.render.filepath=str(OUT/'basketball-preview.png');bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'basketball-detail.blend'));bpy.ops.render.render(write_still=True)
(OUT/'validation.json').write_text(json.dumps({'radius_metres':.12,'vertices':len(ball.data.vertices),'triangles':sum(len(p.vertices)-2 for p in ball.data.polygons),'embedded_maps':list(images),'glb_bytes':(OUT/'basketball-game.glb').stat().st_size,'original_unbranded_prop':True},indent=2))
