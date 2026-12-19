import hashlib

import numpy as np
import torch

from ..algorithms.color_histogram import hist
from ..infrastructure.clip_runtime import encode, lock, phrase
from ..infrastructure.images import crop_box, read, region


@torch.inference_mode()
def observe(data: dict):
    with lock:
        im = read(data["src"])
        box = crop_box(data.get("box"))
        if box:
            im = im.crop(
                tuple(round(a * v) for a, v in zip(box, [im.width, im.height] * 2))
            )
        if min(im.size) < 64 or np.asarray(im.convert("L")).std() < 9:
            return dict(mask=0, box=0, patch=[], quality=False, digest="")
        digest = hashlib.sha256(im.tobytes()).hexdigest()
        v = encode(
            [region(im, (0.32, 0.01, 0.68, 0.45)), region(im, (0.19, 0.18, 0.81, 0.99))]
        )

        def compare(f, *labels):
            return round(
                float(
                    (
                        100
                        * torch.stack([phrase("a photo of " + s) for s in labels])
                        @ f
                    ).softmax(0)[0]
                )
                * 100,
                2,
            )

        mask = compare(
            v[0],
            "a person wearing a full face theatrical mask covering the entire face or balaclava",
            "a person wearing a medical surgical mask",
            "a normal visible human face",
            "a person wearing a hat",
            "a street scene",
        )
        box = compare(
            v[1],
            "a person carrying a huge cardboard parcel in both arms",
            "a person wearing a jacket",
            "a pedestrian walking",
            "a small handbag",
            "a street",
        )
        return dict(
            quality=True,
            digest=digest,
            mask=mask,
            box=box,
            patch=hist(region(im, (0.38, 0.41, 0.62, 0.8))).tolist(),
        )
