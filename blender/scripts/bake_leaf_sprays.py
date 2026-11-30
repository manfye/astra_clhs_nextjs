"""Arrange isolated CC0 leaf scans on four branching sprays for the crown GLB."""
from pathlib import Path
import math
import random
import sys

import numpy as np
from PIL import Image, ImageDraw

SOURCE = Path(__file__).resolve().parents[2] / 'data/materials/poly-haven'
TILE_W, TILE_H = 256, 320


def source_map(kind, mode):
    ext = 'png' if kind == 'alpha' else 'jpg'
    return np.asarray(Image.open(SOURCE / f'island_tree_01_leaves_{kind}.{ext}').convert(mode))


def bake(output):
    diff = source_map('diff', 'RGB').astype(float)
    mask = source_map('alpha', 'L').copy()
    mask[diff[:, :, 1] < diff[:, :, 2] * 1.12] = 0
    # Crown vertex colours carry the lighting gradient. Retain the local colour of each scan.
    diff = np.clip([211, 223, 189] * (np.maximum(diff, 1) / [91, 101, 35]) ** [.56, .7, .32], 0, 255)
    normals = source_map('nor_gl', 'RGB').astype(float) / 127.5 - 1
    # Preserve the scanned differences in gloss while suppressing mirror-like sky patches
    # on the coarse crown normals inherited by small leaves.
    rough = np.rint(105 + .55 * source_map('rough', 'L')).astype(np.uint8)
    blades = [(18, 12, 162, 420), (160, 12, 348, 409), (358, 18, 511, 372),
              (516, 36, 674, 380), (687, 14, 846, 421)]
    rng = random.Random(1913)
    atlases = [Image.new('RGBA', (2*TILE_W, 2*TILE_H), (200, 214, 178, 0)),
               Image.new('RGB', (2*TILE_W, 2*TILE_H), (128, 128, 255)),
               Image.new('L', (2*TILE_W, 2*TILE_H), 180)]
    for tile in range(4):
        top = (TILE_W*(tile % 2), TILE_H*(tile // 2))
        color, normal, matte = [atlas.crop((*top, top[0]+TILE_W, top[1]+TILE_H)) for atlas in atlases]
        stem = ImageDraw.Draw(color)
        bend = rng.uniform(-21, 21)
        def axis(t):
            return (TILE_W*.5 + bend*t*t + 5*math.sin(2.8*t), TILE_H*(.965-.83*t))
        stem.line([axis(i / 18) for i in range(19)], fill=(159, 151, 110, 255), width=2)
        stamps = []
        for level in range(4):
            for side in [-1, 1]:
                t = .08+.198*level+(.025 if side == 1 else 0)
                x, y = axis(t)
                reach = side*TILE_W*(.28-.095*t)*rng.uniform(.85, 1.08)
                rise = TILE_H*rng.uniform(.105, .15)
                def twig(f):
                    return x+reach*f, y-rise*(f+.12*math.sin(math.pi*f))
                stem.line([twig(i/8) for i in range(9)], fill=(162, 151, 106, 255), width=2)
                for f, tilt in [(.36, .40), (.69, 1.21), (.91, .76)]:
                    stamps.append((*twig(f), side*math.cos(tilt), -math.sin(tilt),
                                   rng.uniform(47, 66)*(1-.19*t)))
        stamps.append((*axis(.96), .1, -1, 38))
        rgb = np.array(color)
        nmap = np.array(normal)
        rmap = np.array(matte)
        for bx, by, fx, fy, length in stamps:
            x0,y0,x1,y1 = rng.choice(blades)
            width = length*(x1-x0)/(y1-y0)*rng.uniform(.94, 1.14)
            right = np.array([-fy, fx])
            forward = np.array([fx, fy])
            # Match the source midrib at the petiole, accounting for its lateral offset.
            basal_mask = mask[y1-14:y1, x0:x1]
            cols = np.where(basal_mask>128)[1]
            pivot = np.median(cols)/(x1-x0) if len(cols) else .5
            xlo, xhi = max(0, int(bx-length-width)), min(TILE_W, math.ceil(bx+length+width))
            ylo, yhi = max(0, int(by-length-width)), min(TILE_H, math.ceil(by+length+width))
            yy, xx = np.mgrid[ylo:yhi, xlo:xhi]
            dx, dy = xx-bx, yy-by
            u = (dx*right[0]+dy*right[1])/width+pivot
            v = 1-(dx*fx+dy*fy)/length
            sx = np.clip((x0+u*(x1-x0)).astype(int), x0, x1-1)
            sy = np.clip((y0+v*(y1-y0)).astype(int), y0, y1-1)
            keep = (u>=0)&(u<1)&(v>=0)&(v<1)&(mask[sy,sx]>100)
            patch = rgb[ylo:yhi,xlo:xhi]
            patch[keep,:3] = diff[sy[keep],sx[keep]]
            patch[keep,3] = mask[sy[keep],sx[keep]]
            nx, ny, nz = normals[sy[keep],sx[keep]].T
            vectors = np.stack([nx*right[0]+ny*fx, -nx*right[1]-ny*fy, nz], axis=1)
            vectors /= np.maximum(.01, np.linalg.norm(vectors,axis=1,keepdims=True))
            nmap[ylo:yhi,xlo:xhi][keep] = np.clip((vectors+1)*127.5, 0, 255)
            rmap[ylo:yhi,xlo:xhi][keep] = rough[sy[keep],sx[keep]]
        for atlas, data in zip(atlases, [rgb,nmap,rmap]):
            atlas.paste(Image.fromarray(data), top)
    for atlas, name in zip(atlases, ['diffuse','normal','roughness']):
        atlas.save(output/f'leaf-{name}.png', optimize=True)


if __name__ == '__main__':
    bake(Path(sys.argv[1]))
