import bpy,json,struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/game/basketball'
buf=(OUT/'basketball-game.glb').read_bytes();size=struct.unpack_from('<I',buf,12)[0];g=json.loads(buf[20:20+size])
assert len(g['meshes'])==2 and len(g['images'])==2
assert all('bufferView' in i for i in g['images'])
material=next(m for m in g['materials'] if 'pebbled' in m['name']);assert 'normalTexture' in material;assert 'baseColorTexture' in material['pbrMetallicRoughness']
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender/chung-ling-campus-sports.blend'))
p=bpy.data.objects['Basketball / animated original'];parts=[o for o in p.children if not o.hide_render];assert len(parts)==2
assert len(bpy.data.objects['Basketball / recessed rubber panels'].data.vertices)==1986
scene=bpy.context.scene;scene.frame_set(1);a=p.matrix_world.translation.copy();scene.frame_set(205);b=p.matrix_world.translation.copy();assert (a-b).length>.5
assert all(image.packed_file for image in bpy.data.images if image.name.startswith('Basketball '))
(OUT/'reopen-validation.json').write_text(json.dumps({'embedded_colour_and_normal':True,'visible_parts':len(parts),'original_animation_moves_prop':True,'animation_distance':(a-b).length,'source_reopened':True},indent=2))
print('PASS: portable maps, two prop meshes, hidden legacy ball, packed source textures and inherited shot animation.')
