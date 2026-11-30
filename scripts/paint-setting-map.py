"""Rasterise mapped land cover into the context asset, retaining all source ways in data/."""
import json
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import random

root=Path(__file__).resolve().parents[1]
data=json.loads((root/'data/air-itam-setting.json').read_text())
left,top,right,bottom=data['bounds']
size=(round((right-left)*2),round((bottom-top)*2))
def pixel(p):return (round((p[0]-left)*2),round((p[1]-top)*2))
ground=Image.new('RGB',size,(174,175,153))
draw=ImageDraw.Draw(ground)
colors={'residential':(189,184,167),'cemetery':(134,148,116),'grassland':(142,155,117),
        'wood':(100,128,99),'pitch':(131,154,111),'park':(145,160,122)}
for area in sorted(data['land'],key=lambda a:a['cover']!='residential'):
    draw.polygon([pixel(p) for p in area['points']],fill=colors[area['cover']])
for river in data['rivers']:
    for path in river['paths']:
        pts=[pixel(p) for p in path]
        draw.line(pts,fill=(116,132,105),width=17,joint='curve')
        draw.line(pts,fill=(120,144,137),width=10,joint='curve')
rng=random.Random(680)
noise=Image.new('L',(100,94))
noise.putdata([rng.randrange(112,144) for _ in range(9400)])
noise=noise.resize(size,Image.Resampling.BICUBIC)
ground=ImageChops.add(ground,noise.convert('RGB'),offset=-128)
mask=Image.new('L',size,0)
ImageDraw.Draw(mask).rectangle((38,38,size[0]-38,size[1]-38),fill=255)
mask=mask.filter(ImageFilter.GaussianBlur(13))
Image.composite(ground,Image.new('RGB',size,'#d8d9c9'),mask).save(sys.argv[1],quality=86)
