"""Bake the CC0 Forest Floor scan and a feathered soil patch beneath courtyard trees."""
from pathlib import Path
import sys

import numpy as np
from PIL import Image

SOURCE = Path(__file__).resolve().parents[2] / 'data/materials/poly-haven'


def bake(out):
    def image(channel, size):
        return Image.open(SOURCE/f'forest_floor_{channel}.jpg').resize((size,size), Image.Resampling.LANCZOS)

    rgb = np.array(image('diff', 768), dtype=float)
    luma = rgb @ [.2126, .7152, .0722]
    # Use dry buff and ochre leaf litter like the bell garden photo.
    rgb = .44*rgb + .56*luma[:,:,None]*[1.08,.99,.87]
    diffuse = Image.fromarray(rgb.clip(0,255).astype('uint8'))
    diffuse.save(out/'earth.jpg',quality=88)
    normal = np.array(image('nor_gl', 448), dtype=float)/127.5-1
    normal /= np.maximum(.01, np.linalg.norm(normal,axis=2,keepdims=True))
    Image.fromarray(np.rint((normal+1)*127.5).clip(0,255).astype('uint8')).save(out/'normal.jpg', quality=88)
    image('rough', 256).convert('L').save(out/'roughness.jpg', quality=88)

    size = 512
    y,x = np.mgrid[:size,:size]
    rng = np.random.default_rng(1340)
    def noise(cells):
        grid = Image.fromarray(rng.integers(0,256,(cells,cells),dtype='uint8'))
        return np.asarray(grid.resize((size,size), Image.Resampling.BICUBIC))/255
    cloud = noise(8)*.6 + noise(17)*.4
    radius = np.hypot((x-size/2)/(.49*size), (y-size/2)/(.45*size))
    edge = .91-radius+.29*(cloud-.5)+.15*(noise(91)-.5)
    mask = np.clip(edge*9+.40,0,1)
    # The small tile repeats three times across the larger, irregular footprint.
    tile = np.asarray(diffuse.resize((171,171), Image.Resampling.LANCZOS))
    repeated = tile[y % 171,x % 171]*((.92+.13*cloud)[:,:,None])
    Image.fromarray(np.dstack([repeated.clip(0,255),mask*255]).astype('uint8')).save(out/'tree-bed.png')


if __name__=='__main__':
    bake(Path(sys.argv[1]))
