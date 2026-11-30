"""Bake local sky visibility and model the entrance joinery for the web viewer.

Run with Blender in background mode. Reads the checked-in campus GLB, writes
only the two derived assets in blender/game/frontage.
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "blender/game/frontage"
OUTPUT.mkdir(exist_ok=True)


def bake_sky_visibility():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ROOT / "blender/game/campus/campus-game.glb"))
    vertices, faces = [], []
    # Blender is Z-up, with local north on +Y. Include surrounding occluders
    # within the finite reach of the rays, including extended roof triangles.
    lo, hi = (-68, 89, -10), (83, 124, 28)
    for obj in bpy.context.scene.objects:
        if obj.type != 'MESH':
            continue
        bounds = [obj.matrix_world @ Vector(v) for v in obj.bound_box]
        if any(max(v[i] for v in bounds) < lo[i] or min(v[i] for v in bounds) > hi[i] for i in range(3)):
            continue
        # Transparent panes admit sky. The source exporter batches geometry by material.
        mats = obj.data.materials
        if len(mats) and all(mat and 'glass' in mat.name.lower() for mat in mats):
            continue
        start = len(vertices)
        vertices.extend(obj.matrix_world @ v.co for v in obj.data.vertices)
        faces.extend(tuple(start+i for i in p.vertices) for p in obj.data.polygons)
    if not faces:
        raise RuntimeError("No frontage occluders found")
    bvh = BVHTree.FromPolygons(vertices, faces)
    directions = []
    for i in range(48):
        height = (i+0.5)/48
        radius = math.sqrt(1-height*height)
        angle = i*math.pi*(3-math.sqrt(5))
        directions.append(Vector((radius*math.cos(angle), radius*math.sin(angle), height)))
    # Red-channel 3D texture, x fastest, then viewer y, then viewer z.
    result = bytearray()
    for depth in range(24):
        for row in range(32):
            for col in range(128):
                origin = Vector((-56+col, 112-depth*0.5, row*0.5))
                sky = 0.0
                for direction in directions:
                    distance = bvh.ray_cast(origin, direction, 10.0)[3]
                    sky += 1.0 if distance is None else (distance/10.0)**2
                result.append(round(255*sky/len(directions)))
    (OUTPUT / "gallery-skylight.bin").write_bytes(result)


def build_entrance():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # Work in a centred, upright sign-local plane. Viewer supplies placement.
    bpy.ops.mesh.primitive_cube_add(size=1)
    backing = bpy.context.object
    backing.name = "Canopy fascia • lime paint"
    backing.dimensions = (8.0, 0.105, 0.80)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel = backing.modifiers.new("Rounded plaster arris", 'BEVEL')
    bevel.width, bevel.segments = 0.024, 3
    backing.modifiers.new("Flat fascia normals", 'WEIGHTED_NORMAL')
    paint = bpy.data.materials.new("Warm mineral paint")
    paint.use_nodes = True
    plaster = paint.node_tree.nodes.get("Principled BSDF")
    plaster.inputs["Base Color"].default_value = (0.78, 0.75, 0.65, 1)
    plaster.inputs["Roughness"].default_value = 0.88
    backing.data.materials.append(paint)

    bpy.ops.object.text_add(rotation=(math.pi/2, 0, 0))
    letters = bpy.context.object
    letters.name = "CHUNG LING HIGH SCHOOL • raised metal"
    curve = letters.data
    curve.body = "CHUNG LING HIGH SCHOOL"
    curve.align_x = 'CENTER'
    curve.space_character = 1.08
    curve.extrude, curve.bevel_depth, curve.bevel_resolution = 0.022, 0.004, 1
    curve.resolution_u = 6
    bpy.ops.object.convert(target='MESH')
    # Local X and Y are the lettering face. Centre using the actual ink bounds.
    coords = [v.co for v in letters.data.vertices]
    for axis, extent in [(0, 6.85), (1, 0.46)]:
        lower, upper = min(v[axis] for v in coords), max(v[axis] for v in coords)
        for v in coords:
            v[axis] = (v[axis]-(lower+upper)/2)*extent/(upper-lower)
    letters.location.y = -0.082
    bronze = bpy.data.materials.new("Satin gold bronze")
    bronze.use_nodes = True
    surface = bronze.node_tree.nodes.get("Principled BSDF")
    surface.inputs["Base Color"].default_value = (0.50, 0.27, 0.057, 1)
    surface.inputs["Metallic"].default_value = 0.72
    surface.inputs["Roughness"].default_value = 0.34
    letters.data.materials.append(bronze)
    # The lettering faces north, towards the field. Keep the doors registered
    # in the same world coordinates as the GLB used for the light bake.
    backing.location = (7, 109.82, 4.65)
    letters.rotation_euler.z = math.pi
    letters.location = (7, 109.902, 4.65)
    build_door_details(paint, bronze)
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT / "entrance-joinery.glb"), export_format='GLB', export_apply=True,
                              export_texcoords=False, export_animations=False,
                              export_draco_mesh_compression_enable=True, export_draco_position_quantization=16)


def build_door_details(paint, bronze):
    def finish(name, color, roughness, metallic=0):
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        p = mat.node_tree.nodes.get("Principled BSDF")
        p.inputs["Base Color"].default_value = (*color, 1)
        p.inputs["Roughness"].default_value = roughness
        p.inputs["Metallic"].default_value = metallic
        return mat

    timber = finish("Stained hardwood", (0.085, 0.042, 0.019), 0.49)
    glass = finish("Shaded glass", (0.021, 0.037, 0.034), 0.19, 0.18)
    parts = {}
    def piece(mat, position, size, bevel=0.006):
        bpy.ops.mesh.primitive_cube_add(size=1, location=position)
        obj = bpy.context.object
        obj.dimensions = size
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        mod = obj.modifiers.new("Joinery edges", 'BEVEL')
        mod.width, mod.segments = bevel, 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
        obj.data.materials.append(mat)
        parts.setdefault(mat, []).append(obj)

    # Source rays hit the solid panels at north=108.275 and adjacent plaster
    # at 108.139. The official photo shows divided glazing on the right and
    # a timber leaf with a transom on the left. Pane patterns are inferred.
    for x, courses in [(-9.8, 6), (-4.6, 2), (.6, 1), (13.4, 6), (18.6, 1), (23.8, 2)]:
        piece(timber, (x, 108.29, 1.76), (1.11, 0.04, 2.65))
        for side in [-1, 1]:
            piece(timber, (x+side*0.55, 108.275, 1.76), (0.09, 0.25, 2.72))
        piece(timber, (x, 108.275, 3.10), (1.19, 0.25, 0.09))
        glass_low = {6: 0.67, 1: 2.50, 2: 1.45}[courses]
        height = (3.04-glass_low)/courses
        for row in range(courses):
            for side in [-1, 1]:
                piece(glass, (x+side*0.248, 108.32, glass_low+(row+0.5)*height),
                      (0.46, 0.025, height-0.043))
        piece(timber, (x, 108.345, (3.04+glass_low)/2), (0.034, 0.045, 3.04-glass_low))
        for row in range(courses):
            piece(timber, (x, 108.345, glass_low+row*height), (1.0, 0.05, 0.036))
        if courses < 6:
            for side in [-1, 1]:
                piece(timber, (x+side*0.245, 108.325, (0.58+glass_low)/2),
                      (0.40, 0.04, glass_low-0.73), 0.014)
        piece(bronze, (x+0.39, 108.37, 1.43), (0.046, 0.06, 0.18))
        piece(bronze, (x+0.34, 108.405, 1.45), (0.13, 0.04, 0.026))
        if courses != 1:
            piece(paint, (x, 108.27, 3.22), (1.40, 0.28, 0.15), 0.015)
            piece(paint, (x, 108.28, 3.32), (1.51, 0.31, 0.055), 0.008)

    # One draw per material across the three bays.
    for mat, objects in parts.items():
        bpy.ops.object.select_all(action='DESELECT')
        for obj in objects:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = objects[0]
        bpy.ops.object.join()
        objects[0].name = "Frontage bays / " + mat.name


if '--joinery-only' not in sys.argv:
    bake_sky_visibility()
build_entrance()
