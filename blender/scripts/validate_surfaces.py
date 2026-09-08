import bpy,json
from pathlib import Path
s=bpy.context.scene
assert Path(bpy.data.filepath).name=='chung-ling-campus-surfaces.blend'
roofs=[o for o in s.objects if o.name.startswith('Ceramic roof tiles / section')]
assert len(roofs)==5
count=sum(o['tile_count'] for o in roofs)
assert count==20694
assert len([o for o in s.objects if o.name.startswith('Overlapping ridge barrels / section')])==5
assert all(len(o.data.materials)==5 for o in roofs)
assert len(bpy.data.objects['Playing field / close-range grass blades'].data.polygons)>40000
assert not bpy.data.objects['Pitch painted centre circle'].hide_render
assert len([o for o in s.objects if o.name.startswith('Pitch painted boundary and halfway')])==5
assert len([o for o in s.objects if o.name.startswith('Pitch painted penalty and goal area')])==12
assert len([o for o in s.objects if o.name.startswith('Recessed clear window pane')])==72
assert len([o for o in s.objects if o.name.startswith('Glass pane / clear daylight opening')])==20
assert all(o.hide_render for o in s.objects if o.name.startswith(('Overlapping tile course','Individual tile roll')))
assert bpy.data.objects['Continuous asphalt / resolved road junctions'].data.materials[0].name=='Landscape / aggregate asphalt'
assert any(m.name=='Landscape / aged concrete paving' and m.users>0 for m in bpy.data.materials)
assert all(i.packed_file for i in bpy.data.images if i.source=='FILE')
report={'reopened':True,'physical_tiles':count,'roof_sections':len(roofs),'grass_triangles':len(bpy.data.objects['Playing field / close-range grass blades'].data.polygons),'mesh_pitch_markings':True,'detailed_front_and_hall_preserved':True,'textures_packed':True}
(Path(__file__).resolve().parents[1]/'surfaces-validation.json').write_text(json.dumps(report,indent=2));print('SURFACES_VALIDATED',report)
