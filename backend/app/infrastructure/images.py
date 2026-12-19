import base64
import re
from io import BytesIO
from pathlib import Path

from fastapi import HTTPException
from PIL import Image, ImageOps

from ..core.paths import camera_frames_dir, root


def read(src):
    try:
        if re.fullmatch("/sample_data/[abc]/[01][0-9].png", src):
            src = root / src[1:]
        elif (
            re.fullmatch(r"/camera_frames/C(?:0[1-9]|1[0-2])_[0-9]{2}\.jpg", src)
            and camera_frames_dir.is_dir()
        ):
            src = camera_frames_dir / Path(src).name
        elif src.startswith("data:image/") and len(src) < 22000000:
            src = BytesIO(base64.b64decode(src.split(",", 1)[1], validate=True))
        else:
            raise ValueError
        with Image.open(src, formats=["PNG", "JPEG", "WEBP"]) as im:
            if im.width * im.height > 24000000 or getattr(im, "is_animated", False):
                raise ValueError
            return ImageOps.exif_transpose(im).convert("RGB")
    except Exception:
        raise HTTPException(422, "请选择有效静态图片，限 15 MB / 2400 万像素")


def region(im, b):
    w, h = im.size
    return im.crop(tuple(round(a * v) for a, v in zip(b, [w, h, w, h]))).resize(
        (224, 224)
    )


def crop_box(box):
    if box is None:
        return None
    if (
        not isinstance(box, list)
        or len(box) != 4
        or not all(isinstance(v, (float, int)) and 0 <= v <= 1 for v in box)
        or box[2] - box[0] < 0.02
        or box[3] - box[1] < 0.02
    ):
        raise HTTPException(422, "选区太小，请重新框选")
    return tuple(box)
