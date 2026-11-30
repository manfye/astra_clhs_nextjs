"""Lossless GLB texture repacking. Requires Pillow and cwebp; normal builds do not.
Preserves geometry/animation bytes, source IDs, texture dimensions and decoded RGBA.
"""
import hashlib
import io
import json
from pathlib import Path
import shutil
import struct
import subprocess
import tempfile
import sys
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
registry = json.loads((ROOT / 'scripts/campus-runtime-assets.json').read_text())
sources = [entry if isinstance(entry, str) else entry['source'] for entry in registry]
ASSETS = [name for name in sources if name.endswith('.glb')]
EXT = 'EXT_texture_webp'

def digest(data):
    return hashlib.sha256(data).hexdigest()

def parse(data):
    magic, version, length = struct.unpack_from('<III', data)
    assert (magic, version, length) == (0x46546C67, 2, len(data))
    size, kind = struct.unpack_from('<II', data, 12)
    assert kind == 0x4E4F534A
    doc = json.loads(data[20:20 + size])
    binary_size, kind = struct.unpack_from('<II', data, 20 + size)
    assert kind == 0x004E4942
    assert len(doc['buffers']) == 1 and 'uri' not in doc['buffers'][0]
    return doc, data[28 + size:28 + size + binary_size]

def view_bytes(doc, binary, index):
    view = doc['bufferViews'][index]
    assert view.get('buffer', 0) == 0
    start = view.get('byteOffset', 0)
    return binary[start:start + view['byteLength']]

def rgba(data):
    with Image.open(io.BytesIO(data)) as image:
        return image.size, image.convert('RGBA').tobytes()

def pack(doc, binary):
    doc['buffers'][0]['byteLength'] = len(binary)
    raw = json.dumps(doc, separators=(',', ':'), ensure_ascii=False).encode()
    raw += b' ' * (-len(raw) % 4)
    binary += b'\0' * (-len(binary) % 4)
    total = 28 + len(raw) + len(binary)
    return (struct.pack('<IIIII', 0x46546C67, 2, total, len(raw), 0x4E4F534A)
            + raw + struct.pack('<II', len(binary), 0x004E4942) + binary)

def optimize(relative, temporary, source=None, destination=None):
    source = source or ROOT / 'blender/game' / relative
    original = source.read_bytes()
    doc, binary = parse(original)
    old_doc = json.loads(json.dumps(doc))
    replacements, webp_images, image_hashes = {}, set(), {}
    canonical, converted, saved_images = {}, 0, 0
    images = doc.get('images', [])
    cache = {}
    for index, image in enumerate(images):
        if image.get('mimeType') not in ('image/png', 'image/jpeg') or 'bufferView' not in image:
            continue
        raw = view_bytes(doc, binary, image['bufferView'])
        key = digest(raw)
        canonical[index] = image_hashes.setdefault(key, index)
        if key not in cache:
            input_path, output_path = temporary / 'input.png', temporary / 'output.webp'
            if image['mimeType'] == 'image/jpeg':
                with Image.open(io.BytesIO(raw)) as decoded:
                    decoded.convert('RGB').save(input_path)
            else:
                input_path.write_bytes(raw)
            subprocess.run(['cwebp', '-quiet', '-lossless', '-exact', '-m', '6',
                            '-metadata', 'all', str(input_path), '-o', str(output_path)], check=True)
            candidate = output_path.read_bytes()
            assert rgba(raw) == rgba(candidate), f'Pixel mismatch: {relative}/{image.get("name", index)}'
            cache[key] = candidate if len(candidate) < len(raw) else None
        candidate = cache[key]
        if candidate is not None:
            replacements[image['bufferView']] = candidate
            image['mimeType'] = 'image/webp'
            webp_images.add(index)
            converted += 1
            saved_images += len(raw) - len(candidate)
    for texture in doc.get('textures', []):
        index = texture.get('source')
        if index in webp_images:
            texture.setdefault('extensions', {})[EXT] = {'source': canonical[index]}
            del texture['source']
        elif index in canonical:
            texture['source'] = canonical[index]
    if webp_images:
        for name in ['extensionsUsed', 'extensionsRequired']:
            doc[name] = list(dict.fromkeys(doc.get(name, []) + [EXT]))
    result = bytearray()
    offsets = {}
    for index, view in enumerate(doc['bufferViews']):
        raw = replacements.get(index, view_bytes(old_doc, binary, index))
        key = digest(raw)
        if key not in offsets:
            result.extend(b'\0' * (-len(result) % 4))
            offsets[key] = len(result)
            result.extend(raw)
        view['byteOffset'] = offsets[key]
        view['byteLength'] = len(raw)
    packed = pack(doc, bytes(result))
    # Validate the serialized artifact, not only the in-memory edit.
    verified, verified_bin = parse(packed)
    for index in range(len(old_doc['bufferViews'])):
        if index not in replacements:
            assert view_bytes(old_doc, binary, index) == view_bytes(verified, verified_bin, index)
    for name in ['nodes', 'meshes', 'accessors', 'materials', 'animations', 'skins', 'scenes']:
        assert old_doc.get(name) == verified.get(name), f'{name} changed'
    for index, image in enumerate(images):
        if index in webp_images:
            assert rgba(view_bytes(old_doc, binary, old_doc['images'][index]['bufferView'])) == rgba(view_bytes(verified, verified_bin, image['bufferView']))
    standalone = destination is not None
    destination = destination or ROOT / 'blender/web-assets' / relative
    destination.parent.mkdir(parents=True, exist_ok=True)
    # Retain the original if structural overhead outweighs byte savings.
    output = packed if len(packed) < len(original) else original
    stage = temporary / 'textures.glb'
    geometry = temporary / 'compressed.glb'
    stage.write_bytes(output)
    subprocess.run(['node', str(ROOT/'scripts/meshopt-glb.mjs'), str(stage), str(geometry)], check=True)
    output = geometry.read_bytes()
    if not standalone and len(original) - len(output) < 256:
        output = original
        converted = 0
    if standalone or len(output) < len(original):
        destination.write_bytes(output)
    entry = {'source': relative, 'source_sha256': digest(original), 'optimized_sha256': digest(output),
             'original_bytes': len(original), 'optimized_bytes': len(output), 'converted_images': converted,
             'decoded_rgba_identical': True, 'geometry_animation_bytes_identical': True}
    print(f'{relative}: {len(original):,} -> {len(output):,} bytes', flush=True)
    return entry

if __name__ == '__main__':
    if not shutil.which('cwebp'):
        raise SystemExit('Install cwebp to regenerate; normal builds use the checked optimized assets.')
    with tempfile.TemporaryDirectory(prefix='campus-lossless-') as temp:
        if len(sys.argv) == 4 and sys.argv[1] == '--file':
            src, dest = map(Path,sys.argv[2:])
            optimize(src.name, Path(temp), src, dest)
            sys.exit(0)
        report = [optimize(asset, Path(temp)) for asset in ASSETS]
    (ROOT / 'blender/web-assets/manifest.json').write_text(json.dumps({'version': 2, 'method': 'Lossless WebP, identical-buffer deduplication and lossless meshopt streams', 'assets': report}, indent=2) + '\n')
