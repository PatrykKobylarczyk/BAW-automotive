# Wycina auta z tła zdjęć galerii (rembg, isnet-general-use) do public/cutouts/galeria.
# Użycie: pip install rembg scipy && python3 scripts/wytnij-galerie.py scripts/wytnij-galerie.txt
# Każda linia listy: <źródło względem public> <cel względem public>
# Zdjęcie (bez przezroczystości): maska z rembg. Render z przezroczystym tłem: jego własna maska.
# W obu przypadkach dziury zamknięte wewnątrz auta (bieżnik opon, felgi, szyby) są wypełniane,
# żeby na białym tle nie było białych plamek.
import os
import pathlib
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

root = pathlib.Path(__file__).resolve().parent.parent / "public"
session = None


def disk(r):
    y, x = np.ogrid[-r : r + 1, -r : r + 1]
    return x * x + y * y <= r * r


def solid(a):
    """Alpha 0..1 -> alpha with holes inside the car closed and filled."""
    core = a > 0.5
    closed = ndimage.binary_closing(np.pad(core, 8), structure=disk(4))[8:-8, 8:-8]
    filled = ndimage.binary_fill_holes(closed)
    return np.maximum(a, filled.astype(np.float32))


def fill_colors(rgb, a_old, a_new):
    """For a render, pixels that were transparent have no usable colour: take it from the nearby opaque pixels."""
    need = (a_new > a_old + 0.01)
    if not need.any():
        return rgb
    w = a_old[..., None]
    num, den = rgb * w, w.copy()
    out = rgb.copy()
    for sigma in (2, 4, 8, 16):
        n = np.dstack([ndimage.gaussian_filter(num[..., c], sigma) for c in range(3)])
        d = ndimage.gaussian_filter(den[..., 0], sigma)[..., None]
        est = n / np.maximum(d, 1e-4)
        ok = need & (d[..., 0] > 0.05)
        mix = (1 - a_old)[..., None]
        out[ok] = (rgb * (1 - mix) + est * mix)[ok]
        need = need & ~ok
        if not need.any():
            break
    return out


jobs = [line.split() for line in open(sys.argv[1]) if line.strip()]
for src, dst in jobs:
    im = Image.open(root / src)
    if im.mode == "RGBA":
        arr = np.asarray(im).astype(np.float32)
        rgb, a = arr[..., :3], arr[..., 3] / 255
        a2 = solid(a)
        rgb = fill_colors(rgb, a, a2)
        a = a2
    else:
        if session is None:
            from rembg import new_session
            session = new_session("isnet-general-use")
        from rembg import remove

        im = im.convert("RGB")
        m = remove(im, session=session, only_mask=True, post_process_mask=True)
        a = np.asarray(m).astype(np.float32)
        a = np.clip((a - 20) / (235 - 20), 0, 1)  # crisp up faint shadow residue
        a[a < 0.04] = 0
        a = solid(a)
        rgb = np.asarray(im).astype(np.float32)
    rgba = np.dstack([np.clip(rgb, 0, 255), a * 255]).round().astype(np.uint8)
    out = Image.fromarray(rgba, "RGBA")
    ys, xs = np.where(a > 0.1)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    pad = int(0.05 * max(x1 - x0, y1 - y0))
    out = out.crop((max(0, x0 - pad), max(0, y0 - pad), min(out.width, x1 + pad + 1), min(out.height, y1 + pad + 1)))
    os.makedirs((root / dst).parent, exist_ok=True)
    out.save(root / dst, "WEBP", quality=88, method=6, exact=False)
    print(dst, out.size)
