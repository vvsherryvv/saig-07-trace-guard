from pathlib import Path
from functools import lru_cache
from io import BytesIO
import base64, threading, hashlib, re
import torch, clip, numpy as np
from PIL import Image, ImageOps
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware
from torch.nn.functional import normalize

root = Path(__file__).resolve().parent
app = FastAPI(docs_url=None, redoc_url=None)
app.add_middleware(
    TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"]
)
for d in ("static", "sample_data"):
    app.mount("/" + d, StaticFiles(directory=root / d))


@app.get("/")
def home():
    return FileResponse(root / "static/index.html")


device = "mps" if torch.backends.mps.is_available() else "cpu"
net, transform = clip.load(str(root / "models/ViT-B-16.pt"), device="cpu", jit=False)
net = net.to(device).eval()
lock = threading.Lock()


def encode(frames):
    return normalize(
        net.encode_image(torch.stack([transform(f) for f in frames]).to(device)).float()
    ).cpu()


@lru_cache(128)
def phrase(s):
    return normalize(
        net.encode_text(clip.tokenize([s], truncate=True).to(device)).float()
    ).cpu()[0]


def read(src):
    try:
        if re.fullmatch("/sample_data/[abc]/[01][0-9].png", src):
            src = root / src[1:]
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


def hist(im):
    a = np.array(im.resize((40, 40)).convert("HSV"), dtype=int)
    v = np.bincount(
        (a[:, :, 0] // 16 * 16 + a[:, :, 1] // 64 * 4 + a[:, :, 2] // 64).flatten(),
        minlength=256,
    )
    return torch.tensor(np.sqrt(v / v.sum()), dtype=torch.float32)


cache = {}


def features(src, mode):
    key = (mode, hashlib.sha256(src.encode()).digest())
    if key in cache:
        return cache[key]
    im = read(src)
    if mode == "衣物":
        # Restrict comparison to a centered garment swatch. No full-frame embedding.
        f = region(im, (0.412, 0.39, 0.588, 0.575))
        out = (torch.cat([hist(f), hist(f.crop((40, 0, 184, 224)))]), hist(f))
    else:
        f = region(im, (0.26, 0.25, 0.74, 0.99))
        out = (normalize(encode([im, f]).mean(0), dim=0), hist(f))
    cache[key] = out
    if len(cache) > 400:
        cache.pop(next(iter(cache)))
    return out


lex = "红:red 黑:black 蓝:blue 白:white 黄:yellow 绿:green 粉:pink 橙:orange 紫:purple 棕:brown 灰:gray 外套:jacket 夹克:jacket 上衣:shirt 雨衣:raincoat 衬衫:shirt 短袖:t-shirt 双肩包:backpack 背包:backpack 书包:backpack 包裹:parcel 纸箱:cardboard_box 行李箱:suitcase 拉杆箱:suitcase 箱子:suitcase 电动车:motor_scooter 电瓶车:motor_scooter 摩托车:motorcycle 自行车:bicycle 单车:bicycle 雨伞:umbrella 伞:umbrella 狗:dog 大衣:coat 裙:dress 牛仔裤:jeans 锥:traffic_cone 帽:hat 条纹:striped 骑:riding 拖:pulling 拿:holding 穿:wearing"
words = dict(x.split(":") for x in lex.split())


def translate(q):
    terms = re.findall("|".join(sorted(words, key=len, reverse=True)), q)
    if not terms:
        raise HTTPException(422, "未识别到物品或颜色，请换用外套、背包、行李箱等描述")
    return "street photograph of " + " ".join(words[t].replace("_", " ") for t in terms)


@app.post("/search")
@torch.inference_mode()
def search(data: dict):
    with lock:
        mode = data["mode"]
        if not 0 < len(data["images"]) <= 160:
            raise HTTPException(422, "图库需 1 至 160 张")
        if mode == "文字":
            q = translate(data["query"][:150])
            vec = phrase(q)
        else:
            vec, color = features(data["query"], mode)
        scores = []
        for src in data["images"]:
            v, c = features(src, mode)
            score = float(v @ vec)
            if mode == "衣物":
                score /= 2
            if mode == "物品":
                score = 0.85 * score + 0.15 * float(c @ color)
            scores.append(round(score * 100, 2))
        return dict(scores=scores)


@app.post("/observe")
@torch.inference_mode()
def observe(data: dict):
    with lock:
        im = read(data["src"])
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
            mask=mask, box=box, patch=hist(region(im, (0.38, 0.41, 0.62, 0.8))).tolist()
        )
