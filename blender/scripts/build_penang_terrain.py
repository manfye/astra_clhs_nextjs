"""Build the distant terrain from the compact campus-centred elevation sample.

blender -b -P blender/scripts/build_penang_terrain.py
To refresh the sample, append -- /path/to/N05E100.hgt.gz (Mapzen Skadi).
"""
import csv
import gzip
import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SAMPLE = ROOT / "data/penang-terrain.csv"
OUTPUT = ROOT / "blender/game/landscape"
ORIGIN = json.loads((ROOT / "src/components/campus-data.json").read_text())["origin"]
BEARINGS = 192
# Finer spacing in the foothills, coarser on distant ridges.
RADII = [round(500 * 24 ** (i / 56)) for i in range(57)]


def refresh_sample(tile):
    with gzip.open(tile, "rb") as stream:
        heights = np.frombuffer(stream.read(), dtype=">i2").reshape(3601, 3601)

    def elevation(east, north):
        lat = ORIGIN["lat"] + north / 111320
        lon = ORIGIN["lon"] + east / (111320 * math.cos(math.radians(ORIGIN["lat"])))
        row, col = (6 - lat) * 3600, (lon - 100) * 3600
        y, x = math.floor(row), math.floor(col)
        dy, dx = row - y, col - x
        cells = heights[y:y + 2, x:x + 2]
        if cells.shape != (2, 2) or cells.min() <= -32768:
            raise ValueError(f"Missing elevation at {lat}, {lon}")
        return (1-dy) * ((1-dx)*cells[0, 0] + dx*cells[0, 1]) + dy * ((1-dx)*cells[1, 0] + dx*cells[1, 1])

    baseline = elevation(0, 0)
    with SAMPLE.open("w", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        for radius in RADII:
            row = []
            for i in range(BEARINGS):
                angle = math.tau * i / BEARINGS
                row.append(round(elevation(radius*math.sin(angle), radius*math.cos(angle)) - baseline))
            writer.writerow([radius, *row])


if "--" in sys.argv:
    refresh_sample(Path(sys.argv[sys.argv.index("--") + 1]))

bpy.ops.wm.read_factory_settings(use_empty=True)
vertices, faces = [], []
with SAMPLE.open() as stream:
    for ring, row in enumerate(csv.reader(stream)):
        radius, *heights = map(int, row)
        assert len(heights) == BEARINGS and radius == RADII[ring]
        # Feather the unsampled campus surround below the existing context plane.
        blend = min(1, (radius - RADII[0]) / 450)
        for i, height in enumerate(heights):
            angle = math.tau * i / BEARINGS
            vertices.append((radius*math.sin(angle), radius*math.cos(angle), blend*height - (1-blend)*8))
            if ring:
                a = (ring-1)*BEARINGS+i
                b = (ring-1)*BEARINGS+(i+1) % BEARINGS
                faces.append((a, b, b+BEARINGS, a+BEARINGS))

mesh = bpy.data.meshes.new("Penang Island • radial elevation sample")
mesh.from_pydata(vertices, [], faces)
mesh.update()
for face in mesh.polygons:
    face.use_smooth = True
land = bpy.data.objects.new("Penang hills • Mapzen terrain", mesh)
bpy.context.collection.objects.link(land)
land["source"] = "Mapzen Terrain Tiles, Skadi N05E100 • global elevation courtesy of USGS"
OUTPUT.mkdir(exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(OUTPUT/"penang-hills.glb"), export_format="GLB",
                          export_animations=False, export_texcoords=False, export_extras=True)
