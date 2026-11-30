"""Build the sparse, clipped shrubs around the bell from the shared garden positions."""
import math
import random

import bpy
from mathutils import Vector


def model_bell_hedges(hedges, floor):
    wood, leaves = ([], [], []), ([], [], [])

    def shoot(start, bend, end, radius):
        verts, faces, colors = wood
        direction = (end-start).normalized()
        axis = direction.cross(Vector((0, 1, 0))).normalized()
        other = direction.cross(axis)
        first = len(verts)
        sides = 3 if radius < .008 else 5
        for ring, (point, scale) in enumerate([(start, 1), (bend, .72), (end, .36)]):
            for side in range(sides):
                angle = math.tau*side/sides
                offset = axis*math.cos(angle) + other*math.sin(angle)
                verts.append(point + offset*(radius*scale))
                shade = .72 + .28*(side/(sides-1)) + .15*(ring/2)
                colors.append((.18*shade, .13*shade, .083*shade, 1))
                if ring:
                    below = first+(ring-1)*sides
                    j = (side+1)%sides
                    faces.append((below+side, below+j, below+sides+j, below+sides+side))

    def blade(base, angle, length, tone, rng):
        verts, faces, colors = leaves
        forward = Vector((math.cos(angle), math.sin(angle), rng.uniform(-.48, .68))).normalized()
        across = Vector((-math.sin(angle), math.cos(angle), rng.uniform(-.35, .35)))
        middle = base + forward*(length*.46)
        ridge = Vector((0, 0, length*.095))
        width = length*rng.uniform(.18, .27)
        first = len(verts)
        verts.extend([base, middle+across*width, middle+ridge, middle-across*width,
                      base+forward*length-ridge])
        faces.extend(tuple(first+j for j in tri) for tri in [(0,2,1),(0,3,2),(1,2,4),(2,3,4)])
        colors.extend([(*[channel*f for channel in tone], 1) for f in [.76,.9,1.15,.77,1.03]])

    for i, hedge in enumerate(hedges):
        rng = random.Random(8714+i)
        base = Vector((hedge['x'], -hedge['z'], floor))
        # The row follows the paving. Some plants have been clipped back harder.
        tangent = Vector((math.cos(hedge['angle']), math.sin(hedge['angle']), 0))
        inward = Vector((-tangent.y, tangent.x, 0))
        height = rng.uniform(.75,1.08)
        spread = rng.uniform(.28,.41)
        def point(u, v, h):
            return base + tangent*u + inward*v + Vector((0, 0, h))
        for stem in range(rng.choice([2,2,3])):
            origin = point(rng.uniform(-.105,.105), rng.uniform(-.07,.07), 0)
            joint = point(rng.uniform(-.12,.12), rng.uniform(-.08,.08), height*rng.uniform(.35,.54))
            shoot(origin, origin.lerp(joint,.42)+tangent*rng.uniform(-.035,.035), joint, rng.uniform(.014,.023))
            for branch in range(3):
                u = (branch-1)*spread + rng.uniform(-.06,.06)
                v = rng.uniform(-.19,.19)
                fork = point(u*.77, v*.78, height*rng.uniform(.71,.85))
                shoot(joint, joint.lerp(fork,.52)+inward*rng.uniform(-.05,.05), fork, .011)
                for sign in [-1,1]:
                    tip = point(u+sign*.055, v+rng.uniform(-.085,.085), height*rng.uniform(.92,1.06))
                    shoot(fork, fork.lerp(tip,.51)+tangent*sign*.026, tip, .0055)
                    angle = rng.uniform(0,math.tau)
                    pairs = rng.randrange(3,7)
                    for k in range(pairs):
                        leaf_base = fork.lerp(tip, .16+.80*k/(pairs-1))
                        for side in [0,1]:
                            green = rng.uniform(.095,.22)
                            tone = (green*rng.uniform(.44,.78), green, green*rng.uniform(.14,.32))
                            blade(leaf_base, angle+k*1.1+side*math.pi, rng.uniform(.068,.115), tone, rng)

    for name, data in [('Bell hedge / branching stems', wood), ('Bell hedge / folded leaves', leaves)]:
        verts, faces, colors = data
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], faces)
        mesh.update()
        attr = mesh.color_attributes.new(name='Garden colour', type='FLOAT_COLOR', domain='POINT')
        mesh.color_attributes.active_color = attr
        attr.data.foreach_set('color', [c for color in colors for c in color])
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        shader = mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value = .91 if data is wood else .74
        mesh.materials.append(mat)
        for poly in mesh.polygons:
            poly.use_smooth = True
        obj = bpy.data.objects.new(name,mesh)
        obj['bellHedge'] = True
        bpy.context.collection.objects.link(obj)
