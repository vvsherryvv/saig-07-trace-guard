import hashlib

import numpy as np
import torch
from torch.nn.functional import normalize

from ..infrastructure.clip_runtime import encode
from ..infrastructure.images import crop_box, read, region
from .color_histogram import hist

cache = {}


def features(src, mode, box=None):
    box = crop_box(box)
    key = (mode, box, hashlib.sha256(src.encode()).digest())
    if key in cache:
        return cache[key]
    im = read(src)
    if mode == "衣物":
        # Restrict comparison to a centered garment swatch. No full-frame embedding.
        f = region(im, box or (0.412, 0.39, 0.588, 0.575))
        out = (torch.cat([hist(f), hist(f.crop((40, 0, 184, 224)))]), hist(f))
    elif mode == "文字":
        # Multi-crop overhead CCTV encoding (full frame + 2x2 quadrants + center) so small vehicles/pedestrians retrieve accurately
        crops = [
            im,
            region(im, (0.0, 0.0, 0.55, 0.55)),
            region(im, (0.45, 0.0, 1.0, 0.55)),
            region(im, (0.0, 0.45, 0.55, 1.0)),
            region(im, (0.45, 0.45, 1.0, 1.0)),
            region(im, (0.2, 0.2, 0.8, 0.8)),
        ]
        out = (encode(crops), hist(region(im, (0.26, 0.25, 0.74, 0.99))))
    else:
        if box:
            im = region(im, box)
        f = region(im, (0.26, 0.25, 0.74, 0.99))
        out = (normalize(encode([im, f]).mean(0), dim=0), hist(f))
    if mode == "物品":
        # Reduce the influence of gray pavement in the central object swatch.
        hsv = np.asarray(region(im, (0.32, 0.38, 0.68, 0.95)).convert("HSV"), dtype=int)
        counts = np.bincount(
            (hsv[:, :, 0] // 12).flatten(),
            weights=((hsv[:, :, 1] / 255) ** 2).flatten(),
            minlength=22,
        )
        out = (*out, normalize(torch.tensor(counts, dtype=torch.float32), dim=0))
    cache[key] = out
    if len(cache) > 400:
        cache.pop(next(iter(cache)))
    return out
