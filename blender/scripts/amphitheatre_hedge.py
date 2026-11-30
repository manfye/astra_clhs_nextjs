"""Build the clipped amphitheatre hedge along the shared curved brick planter."""
import math
import random

import bpy
from mathutils import Vector


def model_amphitheatre_hedge(court, planters):
    rng = random.Random(200609)
    vertices, colors, faces = [], [], []
    radius = court['radius']
    start = planters[0]['angle'] - planters[0]['length'] / (2 * radius)
    stop = planters[-1]['angle'] + planters[-1]['length'] / (2 * radius)
    width = planters[0]['depth'] / 2
    length = (stop - start) * radius
    # Small broad-leaved shoots follow the top and both faces of the clipped row.
    # Neighbouring shoots share some colour and height, as on individual shrubs.
    clusters = math.ceil(length / .105)
    for section in range(clusters):
        along = (section + .5) * length / clusters
        mature = .58 + .14 * math.sin(2.1 * along) + .12 * math.sin(4.7 * along + 1)
        for spray in range(12):
            angle = start + (along + rng.uniform(-.047, .047)) / radius
            arc = math.pi * (spray + rng.uniform(.05, .95)) / 12
            outward = Vector((math.sin(angle), -math.cos(angle), 0))
            radial = width * math.cos(arc) + rng.uniform(-.025, .025)
            height = 1.095 + (.29 + .024 * math.sin(4.2 * along)) * math.sin(arc) ** .56
            center = Vector((court['x'], -court['z'], height + rng.uniform(-.032, .032))) + outward * (radius + radial)
            axis = rng.uniform(0, math.tau)
            sun = math.sin(arc) ** .7
            green = rng.uniform(.12, .25) * (.62 + .65 * sun)
            gold = mature + rng.uniform(-.11, .16) + .12 * sun
            for leaf in range(5):
                turn = axis + leaf * 2.4 + rng.uniform(-.28, .28)
                direction = Vector((math.cos(turn), math.sin(turn), rng.uniform(-.66, .78))).normalized()
                side = Vector((-math.sin(turn), math.cos(turn), rng.uniform(-.44, .44)))
                size = rng.uniform(.068, .117)
                base = center + Vector((0, 0, .009 * leaf))
                middle = base + direction * (.49 * size)
                tip = base + direction * size - Vector((0, 0, size * .12))
                span = side * size * rng.uniform(.20, .28)
                first = len(vertices)
                vertices.extend([base, middle + span, middle + Vector((0, 0, size * .10)), middle - span, tip])
                for tri in [(0, 2, 1), (0, 3, 2), (1, 2, 4), (2, 3, 4)]:
                    faces.append(tuple(first + n for n in tri))
                tone = green * rng.uniform(.78, 1.16)
                for light in [.64, .9, 1.10, .78, 1.02]:
                    colors.extend((tone * gold * light, tone * light, tone * .074 * light, 1))

    # At walking height, older foliage in the middle blocks the pale wall behind it.
    # Keep these shaded clumps inside the silhouette formed by individual leaves.
    clumps = math.ceil(length / .24)
    sides = 10
    for index in range(clumps):
        along = (index + .5) * length / clumps
        angle = start + along / radius
        radial = Vector((math.sin(angle), -math.cos(angle), 0))
        tangent = Vector((math.cos(angle), math.sin(angle), 0))
        center = Vector((court['x'], -court['z'], 1.12)) + radius * radial
        first = len(vertices)
        for row, (height, breadth) in enumerate([(0, .80), (.095, 1), (.175, .83), (.21, .17)]):
            for side in range(sides):
                phase = math.tau * side / sides
                point = center + tangent * (.19 * breadth * math.cos(phase))
                point += radial * ((width - .045) * breadth * math.sin(phase))
                vertices.append(point + Vector((0, 0, height + rng.uniform(-.025, .025))))
                shade = (.035 + .013 * row) * rng.uniform(.76, 1.20)
                colors.extend((shade * .53, shade, shade * .086, 1))
                if row:
                    below = first + (row - 1) * sides
                    other = (side + 1) % sides
                    faces.append((below + side, below + sides + side, below + sides + other, below + other))
        faces.append(tuple(range(first + 3 * sides, first + 4 * sides)))

    name = 'Amphitheatre / clipped broadleaf hedge'
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    attr = mesh.color_attributes.new(name='Growth colour', type='FLOAT_COLOR', domain='POINT')
    mesh.color_attributes.active_color = attr
    attr.data.foreach_set('color', colors)
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = .77
    mesh.materials.append(material)
    for poly in mesh.polygons:
        poly.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj['amphitheatreHedge'] = True
    bpy.context.collection.objects.link(obj)
