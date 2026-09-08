"""Build a separate, batched dewan game asset from the architectural master.

Run with Blender --background --threads 8 --python this_file. Source is read-only.
Textures are tiled physical-scale PBR surfaces, not baked lighting. Collision is
separate from render geometry; coordinates remain aligned with the campus.
"""
import bpy, json, math, hashlib
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'blender/game'
OUT.mkdir(exist_ok=True)
(OUT / 'textures').mkdir(exist_ok=True)
SOURCE = ROOT / 'blender/chung-ling-campus-hall-finishes.blend'
bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
source_scene = bpy.context.scene
hall = bpy.data.collections['11 · Rebuilt dewan / photographic architectural study']
originals = [o for col in [hall,bpy.data.collections['16 · Dewan / physical finishes and fixtures']] for o in col.objects if o.type in {'MESH', 'CURVE', 'FONT'} and not o.hide_render]
mirror = bpy.data.objects['Dewan foyer mirror']
originals.append(mirror)
game = bpy.data.scenes.new('Dewan game asset')
bpy.context.window.scene = game
game.render.engine = 'CYCLES'
game.cycles.device = 'CPU'
game.cycles.samples = 4
game.render.bake.margin = 8
game.unit_settings.system = 'METRIC'

# Bake shader microstructure to standard glTF normal maps on a metre-square tile.
# Exportable Principled values remain explicit; unsupported Noise/Bump nodes do
# not silently disappear in the game engine.
def pbr_material(old):
    new = bpy.data.materials.new('Game / ' + old.name)
    new.use_nodes = True
    p = new.node_tree.nodes['Principled BSDF']
    src = next((n for n in old.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if old.use_nodes else None
    if not src:
        p.inputs['Base Color'].default_value = old.diffuse_color
        return new
    for name in ['Base Color', 'Roughness', 'Metallic', 'Transmission Weight', 'IOR', 'Sheen Weight', 'Emission Color', 'Emission Strength']:
        p.inputs[name].default_value = src.inputs[name].default_value
    # Bake linked colour and roughness too: copying only socket defaults
    # silently loses the wear and directional timber introduced in the master.
    for channel in ['Base Color','Roughness','Normal']:
        if not src.inputs[channel].is_linked:continue
        bake_mat=old.copy();nodes=bake_mat.node_tree.nodes;links=bake_mat.node_tree.links
        shader=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
        if channel!='Normal':
            emission=nodes.new('ShaderNodeEmission');links.new(shader.inputs[channel].links[0].from_socket,emission.inputs['Color']);output=next(n for n in nodes if n.type=='OUTPUT_MATERIAL');links.new(emission.outputs[0],output.inputs['Surface'])
        bpy.ops.mesh.primitive_plane_add(size=1);plane=bpy.context.object;plane.data.materials.append(bake_mat)
        image=bpy.data.images.new('Tile '+channel+' / '+old.name,512,512,alpha=False)
        if channel!='Base Color':image.colorspace_settings.name='Non-Color'
        node=nodes.new('ShaderNodeTexImage');node.image=image;nodes.active=node
        bpy.ops.object.bake(type='NORMAL' if channel=='Normal' else 'EMIT')
        slug=''.join(c if c.isalnum() else '-' for c in old.name).strip('-')
        image.filepath_raw=str(OUT/'textures'/(slug+'-'+channel.replace(' ','-').lower()+'.png'));image.file_format='PNG';image.save()
        tex=new.node_tree.nodes.new('ShaderNodeTexImage');tex.image=image
        if channel=='Normal':
            normal=new.node_tree.nodes.new('ShaderNodeNormalMap');new.node_tree.links.new(tex.outputs['Color'],normal.inputs['Color']);new.node_tree.links.new(normal.outputs[0],p.inputs['Normal'])
        else:new.node_tree.links.new(tex.outputs['Color'],p.inputs[channel])
        bpy.data.objects.remove(plane,do_unlink=True);bpy.data.materials.remove(bake_mat)
    return new

materials = {m.name: m for o in originals for m in o.data.materials if m}
converted = {name: pbr_material(mat) for name, mat in materials.items()}
print('MATERIALS_READY', len(converted), flush=True)
bpy.context.window.scene = source_scene
deps = bpy.context.evaluated_depsgraph_get()
meshes = []
colliders = []
solid_prefixes = ('Full-height structural pier', 'Window sill wall', 'Rear entrance wall', 'Foyer side wall', 'Mirror partition', 'Stage platform', 'Stage access tread', 'Stage rear wall')
for original in originals:
    evaluated = original.evaluated_get(deps)
    data = bpy.data.meshes.new_from_object(evaluated, depsgraph=deps)
    data.transform(original.matrix_world)
    ob = bpy.data.objects.new(original.name, data)
    game.collection.objects.link(ob)
    for i, mat in enumerate(data.materials):
        if mat: data.materials[i] = converted[mat.name]
    # World-scale planar UVs avoid stretched grain and preserve repeated tiling.
    uv = data.uv_layers.new(name='Surface metres')
    data.uv_layers.active_index = len(data.uv_layers)-1
    uv.active_render = True
    for face in data.polygons:
        axis = max(range(3), key=lambda a: abs(face.normal[a]))
        axes = [(1, 2), (0, 2), (0, 1)][axis]
        for li in face.loop_indices:
            v = data.vertices[data.loops[li].vertex_index].co
            uv.data[li].uv = (v[axes[0]], v[axes[1]])
    meshes.append(ob)
    if original.name.startswith(solid_prefixes):
        points = [original.matrix_world @ Vector(c) for c in original.bound_box]
        lo = [min(v[a] for v in points) for a in range(3)]
        hi = [max(v[a] for v in points) for a in range(3)]
        # glTF/Three Y-up mapping: Blender (x,y,z) -> (x,z,-y).
        colliders.append({'name': original.name, 'min': [lo[0],lo[2],-hi[1]], 'max': [hi[0],hi[2],-lo[1]]})

bpy.context.window.scene = game
# Static batching by material keeps draw calls bounded. Glass remains its own
# batch and metadata makes its transmission requirement discoverable.
bpy.ops.object.select_all(action='DESELECT')
for ob in meshes: ob.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.join()
joined = bpy.context.object
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.separate(type='MATERIAL')
bpy.ops.object.mode_set(mode='OBJECT')
render_objects = [o for o in game.objects if o.type == 'MESH']
for ob in render_objects:
    # Separation retains unused material slots; remove them before exporting.
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.material_slot_remove_unused()
    ob.name = 'Dewan / ' + ob.data.materials[0].name.removeprefix('Game / ')
    ob['asset_role'] = 'static_render'
    ob['collision'] = 'External AABBs in dewan-collision.json'
    ob.data.calc_loop_triangles()
triangles = sum(len(o.data.loop_triangles) for o in render_objects)

floor_object = bpy.data.objects['Green assembly floor']
floor_points = [floor_object.matrix_world @ Vector(c) for c in floor_object.bound_box]
floor_min = [min(v[a] for v in floor_points) for a in range(3)]
floor_max = [max(v[a] for v in floor_points) for a in range(3)]
floors = []
for name in ['Green assembly floor', 'Foyer floor']:
    source_floor = bpy.data.objects[name]
    points = [source_floor.matrix_world @ Vector(c) for c in source_floor.bound_box]
    lo = [min(v[a] for v in points) for a in range(3)]
    hi = [max(v[a] for v in points) for a in range(3)]
    floors.append({'name':name, 'min':[lo[0],hi[2],-hi[1]], 'max':[hi[0],hi[2],-lo[1]]})
collision = {'coordinate_system': 'glTF Y up, metres, campus world coordinates',
             'approximate': True, 'character_radius': 0.28,
             'floor': {'min': [floor_min[0], floor_max[2], -floor_max[1]], 'max': [floor_max[0], floor_max[2], -floor_min[1]]},
             'floors': floors,
             'boxes': colliders,
             'note': 'Solid walls, piers, mirror and stage; no collision on curtains or glass. Add engine character controller, floor grounding and stair handling.'}
(OUT / 'dewan-collision.json').write_text(json.dumps(collision, indent=2))
game['provenance'] = 'Photo-inspired approximate hall; not surveyed. OpenStreetMap campus attribution retained in project data.'
game['source_sha256'] = hashlib.sha256(SOURCE.read_bytes()).hexdigest()
game['game_status'] = 'Static hall asset only; controller, audio, mirror reflection and lighting require engine integration.'
# Remove source scenes and their orphaned data from the derived file only.
# The editable architectural master on disk is never saved by this script.
for other in list(bpy.data.scenes):
    if other != game: bpy.data.scenes.remove(other)
bpy.data.orphans_purge(do_recursive=True)
for ob in render_objects: ob.select_set(True)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / 'dewan-game.blend'), compress=True)
bpy.ops.export_scene.gltf(filepath=str(OUT / 'dewan-game.glb'), export_format='GLB',
                         use_selection=True, export_animations=False, export_cameras=False,
                         export_lights=False, export_extras=True, export_yup=True)
report = {'source': str(SOURCE), 'source_objects':len(originals), 'render_batches':len(render_objects),
          'triangles':triangles, 'collision_boxes':len(colliders), 'glb_bytes':(OUT/'dewan-game.glb').stat().st_size,
          'source_sha256':game['source_sha256'], 'scope':'refined dewan static asset; combined campus package requires regeneration to include this finish pass'}
(OUT / 'export-report.json').write_text(json.dumps(report, indent=2))
print('GAME_EXPORT_COMPLETE', report, flush=True)
