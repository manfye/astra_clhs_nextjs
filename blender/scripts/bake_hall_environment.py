"""Bake a small daylight reflection probe from the authored Huai Ze Hall mesh."""
import math
from pathlib import Path
import bpy

ROOT = Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(ROOT/'blender/game/dewan-game.glb'))
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 12
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = 512, 256
scene.render.resolution_percentage = 100
world = bpy.data.worlds.new('Overcast daylight outside the hall')
world.use_nodes = True
sky = world.node_tree.nodes.get('Background')
sky.inputs[0].default_value = (.80, .90, 1.0, 1)
sky.inputs[1].default_value = 1.2
scene.world = world
# Lit battens run below the side galleries. The camera sees their reflected
# light alongside the existing curtains, timber, window openings and court.
for x in [-4.4,18.4]:
    for north in [59,73,87]:
        light = bpy.data.lights.new('Gallery daylight fill',type='AREA')
        light.energy, light.shape, light.size, light.size_y = 230, 'RECTANGLE', 1, 8
        light.color = (1,.95,.86)
        obj = bpy.data.objects.new('Gallery daylight fill', light)
        scene.collection.objects.link(obj)
        obj.location = (x,north,4.9)
bpy.ops.object.camera_add(location=(7,73,.91),rotation=(math.pi/2,0,-math.pi/2))
camera = bpy.context.object
camera.data.type = 'PANO'
camera.data.panorama_type = 'EQUIRECTANGULAR'
scene.camera = camera
scene.view_settings.view_transform = 'AgX'
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 88
scene.render.filepath = str(ROOT/'blender/game/school/hall-reflection.jpg')
bpy.ops.render.render(write_still=True)
