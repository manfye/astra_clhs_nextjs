"""Build a classroom furniture kit and metric ground finishes for the school."""
import math
import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, roughness, metal=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metal
    return mat


blue = material('Moulded ocean-blue polypropylene', (.022, .215, .34), .43)
frame = material('Graphite powder-coated tubing', (.075, .083, .083), .44, .3)
top = material('Grey high-pressure laminate', (.060, .065, .069), .60)
edge = material('Charcoal desk edge band', (.065, .068, .061), .6)
nickel = material('Brushed fixture aluminium', (.45, .48, .47), .34, .75)
fabric = material('Projection fabric, warm white', (.76, .79, .75), .92)
ink = material('Marker blue and tray eraser', (.022, .08, .14), .56)


def group(name):
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    return root


station = group('Classroom desk and chair')
board = group('Classroom board fittings')


def bevel(obj, radius, segments=3):
    mod = obj.modifiers.new('Soft manufactured edge', 'BEVEL')
    mod.width, mod.segments = radius, segments
    bpy.ops.object.modifier_apply(modifier=mod.name)
    normal = obj.modifiers.new('Face weighted normals', 'WEIGHTED_NORMAL')
    bpy.ops.object.modifier_apply(modifier=normal.name)


def box(parent, mat, pos, size, radius, segments=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    obj = bpy.context.object
    obj.parent = parent
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel(obj, radius, segments)
    obj.data.materials.append(mat)
    return obj


def tube(parent, mat, start, end, r):
    a, b = Vector(start), Vector(end)
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=r, depth=(b-a).length, location=(b+a)/2)
    obj = bpy.context.object
    obj.parent = parent
    obj.rotation_euler = (b-a).to_track_quat('Z', 'Y').to_euler()
    for face in obj.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    obj.data.materials.append(mat)


# The desk top and books retain their existing heights. Positive Blender Y
# points towards the pupil, away from the board.
box(station, edge, (0, 0, 1.165), (.95, .60, .062), .017)
box(station, top, (0, 0, 1.19), (.945, .595, .018), .008)
for sign in [-1, 1]:
    for side in [-1, 1]:
        tube(station, frame, (sign*.395, side*.235, .503), (sign*.38, side*.214, 1.145), .0165)
        tube(station, edge, (sign*.395, side*.235, .501), (sign*.395, side*.235, .527), .020)
    tube(station, frame, (sign*.38, -.21, .963), (sign*.38, .21, .963), .012)
    tube(station, frame, (-.38, sign*.19, .964), (.38, sign*.19, .964), .012)
for x in np.linspace(-.34, .34, 9):
    tube(station, frame, (x, -.19, .962), (x, .19, .962), .005)

# One continuous curved back around a real through-opening. Chamfer the
# front and back lips so highlights follow the moulded profile.
mesh = bpy.data.meshes.new('Pressed chair back with handhold')
verts, faces = [], []
steps = 48
for ring in range(4):
    for i in range(steps):
        a = math.tau*i/steps
        cx, sz = math.cos(a), math.sin(a)
        def soft_square(t, exponent):
            return math.copysign(abs(t)**exponent, t)
        if ring in (0, 3):
            x = .221*soft_square(cx, .47)
            z = 1.128+.219*soft_square(sz, .57)
        else:
            x = .088*soft_square(cx, .72)
            z = 1.249+.033*soft_square(sz, .76)
        y = .835+.155*(z-1.05)-.055*(x/.22)**2
        verts.append((x, y+(.025 if ring >= 2 else 0), z))
for r in range(4):
    for i in range(steps):
        j = (i+1)%steps
        faces.append((r*steps+i, r*steps+j, ((r+1)%4)*steps+j, ((r+1)%4)*steps+i))
mesh.from_pydata(verts, [], faces)
obj = bpy.data.objects.new('Moulded chair back', mesh)
bpy.context.collection.objects.link(obj)
obj.parent = station
bpy.context.view_layer.objects.active = obj
for face in mesh.polygons:
    face.use_smooth = True
mesh.materials.append(blue)
bevel(obj, .004)
box(station, blue, (0, .65, .873), (.439, .418, .053), .026)
for sign in [-1, 1]:
    for side in [-1, 1]:
        tube(station, frame, (sign*.193, .65+side*.174, .505),
             (sign*.158, .65+side*.145, .855), .013)
    tube(station, frame, (sign*.146, .788, .85), (sign*.146, .821, 1.065), .012)
    tube(station, nickel, (sign*.146, .815, 1.025), (sign*.146, .86, 1.025), .012)

# Front of the board faces Blender +Y. Keep the screen blank and retain
# the original writing surfaces on both sides.
box(board, nickel, (0, .087, 3.047), (1.46, .105, .098), .019)
box(board, fabric, (0, .092, 2.515), (1.31, .021, .98), .005)
tube(board, frame, (-.685, .101, 2.02), (.685, .101, 2.02), .014)
for side in [-1, 1]:
    box(board, nickel, (side*1.61, .044, 2.36), (.016, .019, 1.31), .004)
box(board, nickel, (0, .105, 1.669), (3.27, .095, .019), .006)
for x in [-1.16, -.84]:
    tube(board, fabric, (x, .114, 1.69), (x+.14, .114, 1.69), .009)
    tube(board, ink, (x+.095, .114, 1.69), (x+.14, .114, 1.69), .011)
box(board, ink, (.91, .11, 1.694), (.15, .045, .029), .007)

# Join by material within each kit to keep draw counts low. Apply all object
# transforms first, leaving module origins aligned in metres.
lesson = group('Projected geometry lesson')
paper = material('Projected pale cyan', (.50, .69, .72), .94)
paper.node_tree.nodes.get('Principled BSDF').inputs['Emission Color'].default_value = (.23, .42, .47, 1)
paper.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value = .42
lines = material('Projected blue ink', (.035, .107, .14), .87)
box(lesson, paper, (0, .106, 2.515), (1.24, .003, .91), .001)
def caption(message, x, z, size):
    bpy.ops.object.text_add(location=(x, .111, z), rotation=(math.pi/2, 0, math.pi))
    label = bpy.context.object
    label.parent = lesson
    label.data.body = message
    label.data.size = size
    label.data.materials.append(lines)
    bpy.ops.object.convert(target='MESH')

caption('Similar triangles', .535, 2.805, .093)
caption('Corresponding sides are in proportion.', .535, 2.69, .041)
for x, width in [(.51, .39), (-.07, .51)]:
    points = [(x, .112, 2.27), (x-width, .112, 2.27), (x-width, .112, 2.27+.64*width)]
    for i in range(3):
        tube(lesson, lines, points[i], points[(i+1)%3], .005)
caption('AB / DE  =  BC / EF  =  AC / DF', .535, 2.12, .047)
# Label each triangle in the order used by the projected example.
for text, x, z in [('A', .53, 2.21), ('B', .14, 2.21), ('C', .10, 2.55),
                   ('D', -.06, 2.21), ('E', -.56, 2.21), ('F', -.54, 2.63)]:
    caption(text, x, z, .039)

# One fitted ground-floor window for the covered Form 6 frontage. Local X
# follows the mapped wall, +Y faces the path and Z is the existing sill height.
sash = group('Form 6 corridor sash')
powder = material('Form 6 / weathered aluminium', (.235, .263, .247), .49, .38)
glazing = material('Form 6 / sheltered window glass', (.074, .156, .153), .22, .24)
sill = material('Form 6 / cast window sill', (.42, .415, .379), .86)
seal = material('Form 6 / sash gasket', (.043, .055, .051), .83)
# The black rebate is visible between the glass and the narrow metal channel.
box(sash, seal, (0, .088, 2), (1.725, .104, 1.67), .006, segments=1)
for x in [-.849, .849]:
    box(sash, powder, (x, .093, 2), (.041, .143, 1.68), .004, segments=1)
for z in [1.179, 2.821]:
    box(sash, powder, (0, .093, z), (1.73, .143, .038), .004, segments=1)
for x in [-.411, 0, .411]:
    box(sash, powder, (x, .153, 2), (.026 if x else .049, .027, 1.61), .003, segments=1)
for z in [1.598, 2, 2.402]:
    box(sash, powder, (0, .153, z), (1.666, .027, .024 if z != 2 else .040), .003, segments=1)
# Small changes in pane slope break up the reflection of the tropical sky.
# The coated panes remain opaque in the study's closed ground-floor shell.
for col in range(4):
    for row in range(4):
        bpy.ops.mesh.primitive_plane_add(size=1, location=((col-1.5)*.412, .146, 2+(row-1.5)*.403))
        pane = bpy.context.object
        pane.parent = sash
        pane.scale = (.391, .38, 1)
        pane.rotation_euler.x = math.radians(-90 + .65*math.sin(col*1.85+row*2.3))
        pane.data.materials.append(glazing)
# Slope the sill outwards to a rounded drip edge.
ledge = box(sash, sill, (0, .112, 1.137), (1.83, .224, .054), .008, segments=1)
ledge.rotation_euler.x = math.radians(-4)

# Three existing model door stations lie behind the mapped frontage. Fit the
# shut leaves to that frontage, using the pale blue paint in the 2006 photo.
door = group('Form 6 corridor door')
enamel = material('Form 6 / faded blue enamel', (.245, .442, .457), .59)
case = material('Form 6 / painted door casing', (.282, .389, .380), .64)
box(door, seal, (0, .029, 1.585), (1.22, .062, 2.27), .004, segments=1)
for sign in [-1, 1]:
    box(door, enamel, (sign*.284, .074, 1.583), (.56, .029, 2.205), .005, segments=1)
    box(door, case, (sign*.598, .065, 1.59), (.056, .11, 2.29), .004, segments=1)
box(door, case, (0, .065, 2.723), (1.25, .11, .057), .005, segments=1)
box(door, nickel, (-.083, .102, 1.49), (.035, .016, .125), .004, segments=1)
tube(door, nickel, (-.083, .11, 1.51), (-.083, .145, 1.51), .012)
tube(door, nickel, (-.083, .145, 1.51), (-.17, .145, 1.51), .012)

sys.path.insert(0, str(Path(__file__).parent))
from hall_gallery import model_gallery
gallery = model_gallery(group, material, box)
for kit in (station, board, lesson, sash, door, gallery):
    by_mat = {}
    for child in list(kit.children):
        by_mat.setdefault(child.data.materials[0], []).append(child)
    for mat, parts in by_mat.items():
        bpy.ops.object.select_all(action='DESELECT')
        for child in parts:
            child.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        if len(parts) > 1:
            bpy.ops.object.join()
        parts[0].name = kit.name+' / '+mat.name

# Construct a repeatable colour, roughness and relief field for each surface.
# Plane UVs are projected in metres on the receiving geometry at runtime.
rng = np.random.default_rng(1762)
n = 768
yy, xx = np.indices((n, n))
def noise(cells):
    coarse = rng.random((cells, cells))
    u, v = xx*cells/n, yy*cells/n
    i, j = u.astype(int), v.astype(int)
    u, v = u%1, v%1
    u, v = u*u*(3-2*u), v*v*(3-2*v)
    return ((1-v)*((1-u)*coarse[j,i]+u*coarse[j,(i+1)%cells])
            + v*((1-u)*coarse[(j+1)%cells,i]+u*coarse[(j+1)%cells,(i+1)%cells]))

def image_node(mat, folder, label, rgb, color, ext='PNG'):
    height,width = rgb.shape[:2]
    image = bpy.data.images.new(label, width, height, alpha=False, is_data=not color)
    rgb = np.broadcast_to(rgb, (height,width,3))
    rgba = np.ones((height,width,4), dtype=np.float32)
    rgba[:,:,:3] = np.clip(rgb,0,1)
    image.pixels.foreach_set(rgba.ravel())
    image.file_format = ext
    image.filepath_raw = str(folder/(label+('.jpg' if ext=='JPEG' else '.png')))
    image.save()
    stored = bpy.data.images.load(image.filepath_raw)
    stored.colorspace_settings.name = 'sRGB' if color else 'Non-Color'
    node = mat.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = stored
    return node.outputs['Color']

with tempfile.TemporaryDirectory() as tmp:
    for index, label in enumerate(['Cast promenade slabs','Weathered road aggregate']):
        mat = material(label,(1,1,1),1)
        p = mat.node_tree.nodes.get('Principled BSDF')
        broad = .58*noise(4)+.29*noise(12)+.13*noise(30)
        granules = noise(192)
        grit = rng.random((n,n))
        if index == 0:
            cell = n//3
            row = yy//cell
            dx = np.mod(xx+np.array([0,cell//2,cell//4])[row],cell)
            dy = yy%cell
            nearest = np.minimum(np.minimum(dx,cell-dx),np.minimum(dy,cell-dy))
            joint = np.clip((1.8+.75*granules-nearest)/2.0,0,1)
            shade = .68+.41*broad+.10*(granules-.5)+.052*(grit-.5)-.33*joint
            palette = [.62,.60,.55]
            rough = .64+.23*broad+.12*joint
            height = granules*.25+grit*.08-joint*2.25
        else:
            shade = .63+.29*broad+.43*(granules-.38)+.36*(grit-.48)
            shade += .55*np.clip((granules-.74)*4,0,1)
            palette = [.34,.345,.33]
            rough = .70+.21*granules+.07*broad
            height = .35*grit+.6*granules
        folder=Path(tmp)
        links=mat.node_tree.links
        links.new(image_node(mat,folder,label+' albedo',shade[:,:,None]*palette,True,'JPEG'),p.inputs['Base Color'])
        links.new(image_node(mat,folder,label+' roughness',rough[:,:,None],False,'JPEG'),p.inputs['Roughness'])
        nx=(np.roll(height,1,1)-np.roll(height,-1,1))*.34
        ny=(np.roll(height,1,0)-np.roll(height,-1,0))*.34
        normal=np.stack((nx,ny,np.ones_like(nx)),axis=2)
        normal/=np.linalg.norm(normal,axis=2,keepdims=True)
        convert=mat.node_tree.nodes.new('ShaderNodeNormalMap')
        links.new(image_node(mat,folder,label+' relief',.5+.5*normal,False),convert.inputs['Color'])
        links.new(convert.outputs['Normal'],p.inputs['Normal'])
        bpy.ops.mesh.primitive_plane_add(size=1,location=(5+index,0,0))
        bpy.context.object.name=label+' sample'
        bpy.context.object.data.materials.append(mat)
        if label == 'Weathered road aggregate':
            # Sun-exposed street aggregate in the 2022 gate photo is lighter than the
            # internal drives. Both finishes share the relief and roughness textures.
            street = mat.copy()
            street.name = 'Faded street aggregate'
            shader = street.node_tree.nodes.get('Principled BSDF')
            previous = shader.inputs['Base Color'].links[0].from_node
            street.node_tree.nodes.remove(previous)
            fade = .95 + .13*(broad-.5) + .26*(granules-.5) + .13*(grit-.5)
            # The colour field needs less resolution than the shared stone relief.
            fade = fade.reshape(n//2,2,n//2,2).mean(axis=(1,3))
            color = fade[:,:,None] * [.58, .52, .42]
            street.node_tree.links.new(image_node(street,folder,'Faded street albedo',color,True,'JPEG'),
                                       shader.inputs['Base Color'])
            bpy.ops.mesh.primitive_plane_add(size=1,location=(7,0,0))
            bpy.context.object.name = street.name+' sample'
            bpy.context.object.data.materials.append(street)
    # Short-cut grass in the school's frontage photograph varies across handfuls
    # of blades as well as across the field. All noise wraps at the tile edges.
    grass = material('Mown field grass', (1, 1, 1), .98)
    dry = .62*noise(5) + .38*noise(17)
    clumps = noise(70) - .5
    blades = rng.random((n, n)) - .5
    blades = (blades + np.roll(blades, (1, 1), axis=(0, 1))) / 2
    shade = 1 + .30*clumps + .30*(noise(155)-.5) + .34*blades
    green = np.array([.415, .466, .181])
    straw = np.array([.585, .498, .192])
    grass_color = (green + (straw-green)*dry[:,:,None]) * shade[:,:,None]
    grass.node_tree.links.new(image_node(grass, Path(tmp), 'Mown grass albedo', grass_color, True, 'JPEG'),
                              grass.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    bpy.ops.mesh.primitive_plane_add(size=1, location=(8,0,0))
    bpy.context.object.name = grass.name+' sample'
    bpy.context.object.data.materials.append(grass)
    output=ROOT/'blender/game/school/walk-detail.glb'
    bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',export_animations=False,
                              export_draco_mesh_compression_enable=True,export_draco_position_quantization=16)
