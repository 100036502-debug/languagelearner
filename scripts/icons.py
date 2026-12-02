"""Regenerate the PNG app icons with Python's standard library."""
import math
import struct
import zlib
from pathlib import Path

HERE = Path(__file__).resolve().parents[1] / 'assets'

def inside(poly, x, y):
    hit = False
    px, py = poly[-1]
    for nx, ny in poly:
        if (py > y) != (ny > y) and x < (nx - px) * (y - py) / (ny - py) + px:
            hit = not hit
        px, py = nx, ny
    return hit

def sample(x, y, mask):
    if not mask and math.hypot(max(abs(x - 96) - 47, 0), max(abs(y - 96) - 47, 0)) > 48:
        return (0, 0, 0, 0)
    c = (182, 155, 255, 255)
    if mask:
        x, y = (x - 96) * 1.16 + 96, (y - 96) * 1.16 + 96
    ink = (37, 23, 71, 255)
    if inside([(138,43),(146,46),(147,54),(121,115),(114,122),(52,146),(43,144),(42,136),(66,76),(73,69)], x, y):
        c = ink
    if math.hypot(x - 95, y - 94) < 13:
        c = (230, 217, 255, 255)
    if (abs(x - 146) <= 4 and 107 <= y <= 136 or abs(y - 122) <= 4 and 132 <= x <= 160 or
        min(math.hypot(x - a, y - b) for a, b in ((146,107),(146,136),(132,122),(160,122))) < 4):
        c = ink
    return c

def chunk(k, data):
    return struct.pack('>I', len(data)) + k + data + struct.pack('>I', zlib.crc32(k + data))

def make(size, filename, mask=False):
    step = 192 / size
    pixels = bytearray()
    for y in range(size):
        pixels.append(0)
        for x in range(size):
            colors = [sample((x + dx) * step, (y + dy) * step, mask) for dx, dy in ((.25,.25),(.25,.75),(.75,.25),(.75,.75))]
            pixels.extend(sum(c[i] for c in colors) // 4 for i in range(4))
    header = struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0)
    (HERE / filename).write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + chunk(b'IDAT', zlib.compress(pixels, 9)) + chunk(b'IEND', b''))

make(192, 'icon-192.png')
make(512, 'icon-512.png')
make(512, 'icon-maskable.png', True)
