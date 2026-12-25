#!/usr/bin/env python3
"""Generate crisp RGBA PNG icons for CyberTab at 16x16, 48x48, and 128x128."""

from pathlib import Path
import math
import struct
import zlib


def png_chunk(chunk_type: bytes, data: bytes) -> bytes:
    crc = zlib.crc32(chunk_type + data) & 0xFFFFFFFF
    return struct.pack(">I", len(data)) + chunk_type + data + struct.pack(">I", crc)


def write_png(path: Path, width: int, height: int, pixels: bytes) -> None:
    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)
        raw.extend(pixels[y * stride : (y + 1) * stride])
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw), level=9)
    data = b"\x89PNG\r\n\x1a\n" + png_chunk(b"IHDR", ihdr) + png_chunk(b"IDAT", idat) + png_chunk(b"IEND", b"")
    path.write_bytes(data)


def clamp(v: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return lo if v < lo else (hi if v > hi else v)


def rounded_rect_sdf(px: float, py: float, half_w: float, half_h: float, r: float) -> float:
    qx = abs(px) - half_w + r
    qy = abs(py) - half_h + r
    outside = math.hypot(max(qx, 0.0), max(qy, 0.0))
    inside = min(max(qx, qy), 0.0)
    return outside + inside - r


def blend(dst: tuple[float, float, float, float], src: tuple[float, float, float, float]) -> tuple[float, float, float, float]:
    sr, sg, sb, sa = src
    dr, dg, db, da = dst
    out_a = sa + da * (1.0 - sa)
    if out_a <= 1e-6:
        return (0.0, 0.0, 0.0, 0.0)
    r = (sr * sa + dr * da * (1.0 - sa)) / out_a
    g = (sg * sa + dg * da * (1.0 - sa)) / out_a
    b = (sb * sa + db * da * (1.0 - sa)) / out_a
    return (r, g, b, out_a)


def render_icon(size: int) -> bytes:
    buf = bytearray(size * size * 4)
    center = size * 0.5
    half = size * 0.44
    radius = size * 0.22
    border_w = max(0.9, size * 0.045)
    aa = 1.0

    for y in range(size):
        for x in range(size):
            px = (x + 0.5) - center
            py = (y + 0.5) - center

            # Base dark rounded square with subtle vertical gradient
            d = rounded_rect_sdf(px, py, half, half, radius)
            mask = clamp(0.5 - d / aa)

            col = (0.0, 0.0, 0.0, 0.0)
            if mask > 0.0:
                t = clamp((y + 0.5) / size)
                br = (9 + 4 * t) / 255.0
                bg = (14 + 10 * t) / 255.0
                bb = (28 + 18 * t) / 255.0

                # Subtle diagonal ambient cyan glow inside tile
                dist_glow = math.hypot(px - size * 0.14, py + size * 0.14) / (size * 0.72)
                glow = clamp(1.0 - dist_glow) ** 2.2 * 0.26
                br = clamp(br + glow * 0.12)
                bg = clamp(bg + glow * 0.78)
                bb = clamp(bb + glow * 0.96)
                col = blend(col, (br, bg, bb, mask))

                # Crisp cyan outer border frame
                edge = clamp(1.0 - abs(d + border_w * 0.5) / (border_w * 0.65))
                if edge > 0.0:
                    col = blend(col, (34 / 255.0, 211 / 255.0, 238 / 255.0, edge * 0.85 * mask))

                # Inner cyber hexagon / grid emblem: rounded diamond + center core + subtle cross ticks
                nx = px / size
                ny = py / size

                # Outer tech ring
                ring_r = 0.255
                ring_d = abs(math.hypot(nx, ny) - ring_r)
                ring_w = max(0.032, 1.1 / size)
                ring_a = clamp(1.0 - ring_d / ring_w)
                if ring_a > 0.0:
                    # Leave a clean subtle notch on top-right for futuristic feel
                    angle = math.atan2(ny, nx)
                    if not (-0.95 < angle < -0.55 and size >= 32):
                        col = blend(col, (34 / 255.0, 211 / 255.0, 238 / 255.0, ring_a * 0.92 * mask))

                # Inner glowing cyan diamond/core
                diamond_d = (abs(nx) + abs(ny)) - 0.115
                diamond_a = clamp(0.5 - diamond_d / max(0.025, 1.2 / size))
                if diamond_a > 0.0:
                    col = blend(col, (103 / 255.0, 232 / 255.0, 249 / 255.0, diamond_a * 0.95 * mask))

                # Electric blue soft aura around core
                core_glow = clamp(1.0 - math.hypot(nx, ny) / 0.22) ** 2.0 * 0.35
                if core_glow > 0.0:
                    col = blend(col, (56 / 255.0, 189 / 255.0, 248 / 255.0, core_glow * mask))

            idx = (y * size + x) * 4
            buf[idx] = int(round(clamp(col[0]) * 255))
            buf[idx + 1] = int(round(clamp(col[1]) * 255))
            buf[idx + 2] = int(round(clamp(col[2]) * 255))
            buf[idx + 3] = int(round(clamp(col[3]) * 255))

    return bytes(buf)


def main() -> None:
    out_dir = Path(__file__).resolve().parent.parent / "public" / "icons"
    out_dir.mkdir(parents=True, exist_ok=True)
    for size in (16, 48, 128):
        target = out_dir / f"icon-{size}.png"
        write_png(target, size, size, render_icon(size))
        print(f"Generated {target} ({size}x{size})")


if __name__ == "__main__":
    main()
