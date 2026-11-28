# TabuTR PNG ikon üretici (bağımlılıksız). Kullanım: python make_icons.py <hedef_klasör>
import struct, sys, zlib, os

BLUE = (37, 99, 235)
RED = (220, 38, 38)
WHITE = (255, 255, 255)

def in_rrect(x, y, x0, y0, x1, y1, r):
    if x < x0 or x > x1 or y < y0 or y > y1:
        return False
    cx = min(max(x, x0 + r), x1 - r)
    cy = min(max(y, y0 + r), y1 - r)
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r

def render(size, maskable=False):
    s = size / 512.0
    rows = []
    for py in range(size):
        row = bytearray([0])
        for px in range(size):
            x, y = (px + 0.5) / s, (py + 0.5) / s
            if maskable:
                inside = True
                # T harfi güvenli alan için küçültülür
                k, off = 0.72, 512 * 0.14
                tx, ty = (x - off) / k, (y - off) / k
            else:
                inside = in_rrect(x, y, 0, 0, 512, 512, 112)
                tx, ty = x, y
            if not inside:
                row += bytes((0, 0, 0, 0))
                continue
            color = BLUE if x + y < 512 else RED
            if in_rrect(tx, ty, 112, 120, 400, 192, 20) or in_rrect(tx, ty, 220, 120, 292, 392, 20):
                color = WHITE
            row += bytes((*color, 255))
        rows.append(bytes(row))
    raw = b''.join(rows)
    def chunk(tag, data):
        c = struct.pack('>I', len(data)) + tag + data
        return c + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    ihdr = struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
for name, size, mask in [('icon-192.png', 192, False), ('icon-512.png', 512, False), ('icon-maskable-512.png', 512, True)]:
    with open(os.path.join(out, name), 'wb') as f:
        f.write(render(size, mask))
    print('yazıldı', name)
