import bpy,json
from pathlib import Path
s=bpy.context.scene
assert Path(bpy.data.filepath).name=='chung-ling-campus-architectural.blend'
assert len([o for o in s.objects if o.type=='CAMERA'])==10
assert len([o for o in s.objects if o.name.startswith('Glass pane / clear daylight opening')])==20
assert len([o for o in s.objects if o.name.startswith('Hanging fabric / soft pleats')])==40
assert bpy.data.materials['Hall / actual transparent window glass'].node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value==1
assert not bpy.data.objects['Dewan foyer mirror'].hide_render
assert 'Bowed proscenium fascia' in bpy.data.objects
assert all(i.packed_file for i in bpy.data.images if i.source=='FILE')
assert all(not a.spaces.active.overlay.show_overlays for screen in bpy.data.screens for a in screen.areas if a.type=='VIEW_3D')
report={'reopened':True,'cameras':10,'transparent_window_openings':20,'fabric_curtains':40,'mirror_retained':True,'viewport_overlays_off':True,'textures_packed':True}
(Path(__file__).resolve().parents[1]/'architectural-validation.json').write_text(json.dumps(report,indent=2));print('ARCHITECTURAL_VALIDATED',report)
