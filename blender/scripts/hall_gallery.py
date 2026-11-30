"""Model the hall gallery seen in the rear-facing reference, with original relief geometry."""
import math

import bpy


def model_gallery(group, material, box):
    root = group('Huai Ze Hall rear gallery')
    gold = material('Hall badge / satin gold', (.80, .48, .052), .43, .38)
    navy = material('Hall badge / indigo enamel', (.021, .031, .087), .53, .15)
    ivory = material('Hall badge / ivory enamel', (.80, .79, .665), .52, .1)
    letters = material('Hall / dark bronze characters', (.073, .037, .025), .54, .22)
    glass = material('Hall / green gallery panes', (.031, .137, .083), .51, .07)
    glass.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value = .23
    frame = material('Hall / warm gallery frame', (.69, .68, .55), .65, .09)
    chinese = bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Arial Unicode.ttf')
    latin = bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Times New Roman.ttf')

    def word(text, x, height, depth, size, mat, font, slant=0):
        bpy.ops.object.text_add(location=(x, -depth, height), rotation=(math.pi/2, 0, slant))
        obj = bpy.context.object
        obj.parent = root
        curve = obj.data
        curve.body, curve.font = text, font
        curve.size, curve.align_x, curve.align_y = size, 'CENTER', 'CENTER'
        curve.extrude = .006 if size > .9 else 0
        curve.resolution_u = 3
        curve.materials.append(mat)
        bpy.ops.object.convert(target='MESH')
        return obj

    # Retain the mullion rhythm of the old model and extend the end panes to
    # the side gallery, where the row meets the wall in the rear photograph.
    dividers = [-11.36, *range(-9, 10, 2), 11.36]
    for left, right in zip(dividers, dividers[1:]):
        box(root, glass, ((left+right)/2, -.036, 6.21), (right-left, .024, 1.19), .004, segments=1)
    for x in dividers:
        box(root, frame, (x, -.065, 6.21), (.090, .079, 1.28), .004, segments=1)
    for z in [5.594, 6.826]:
        box(root, frame, (0, -.067, z), (22.82, .091, .078), .005, segments=1)
    for i, glyph in enumerate('愛吾鍾靈'):
        word(glyph, (i-1.5)*2.10, 5.055, .045, 1.03, letters, chinese)

    center = 8.23

    def badge_shape(name, outline, mat, depth):
        curve = bpy.data.curves.new(name, 'CURVE')
        curve.dimensions, curve.resolution_u = '2D', 3
        curve.fill_mode = 'BOTH'
        curve.extrude, curve.bevel_depth, curve.bevel_resolution = .010, .004, 0
        spline = curve.splines.new('BEZIER')
        spline.bezier_points.add(len(outline)-1)
        for point, (x,z) in zip(spline.bezier_points, outline):
            point.co = (x,z,0)
            point.handle_left_type = point.handle_right_type = 'AUTO'
        spline.use_cyclic_u = True
        obj = bpy.data.objects.new(name, curve)
        bpy.context.collection.objects.link(obj)
        obj.parent = root
        obj.location, obj.rotation_euler = (0,-depth,center),(math.pi/2,0,0)
        curve.materials.append(mat)
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.convert(target='MESH')

    # Profile, clapper, paired enamel flourishes and curved ribbon are separate
    # raised pieces. No pixels from the school photo are used in this asset.
    bell = [(0,.72),(.27,.67),(.36,.54),(.38,.24),(.40,.03),(.51,-.18),
            (.56,-.25),(.32,-.31),(0,-.33),(-.32,-.31),(-.56,-.25),(-.51,-.18),
            (-.40,.03),(-.38,.24),(-.36,.54),(-.27,.67)]
    badge_shape('Bell silhouette',bell,gold,.083)
    badge_shape('Clapper',[(0,-.39),(.073,-.33),(0,-.27),(-.073,-.33)],gold,.078)
    for sign in (-1,1):
        for row in range(4):
            h=.13-.138*row
            leaf=[(.48,h-.16),(.60,h-.11),(.73,h+.11),(.73,h-.06),(.65,h-.15),(.52,h-.20)]
            badge_shape('Enamel laurel',[(sign*x, z) for x,z in leaf],navy,.072)
    ribbon=[(-.77,-.39),(-.41,-.49),(0,-.54),(.41,-.49),(.77,-.39),
            (.77,-.62),(.40,-.72),(0,-.75),(-.40,-.72),(-.77,-.62)]
    badge_shape('Enamel ribbon',ribbon,navy,.084)
    word('C',-.045,center+.18,.111,.55,ivory,latin)
    word('L',.060,center+.10,.115,.55,ivory,latin)
    for i, glyph in enumerate('校學中靈鍾'):
        x=(i-2)*.285
        word(glyph,x,center-.635+.10*(x/.64)**2,.110,.204,ivory,chinese)
    return root
