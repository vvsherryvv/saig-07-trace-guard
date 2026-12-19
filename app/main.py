from pathlib import Path
from functools import lru_cache
from io import BytesIO
import base64, threading, hashlib, re
import torch, numpy as np
from models import clip
from PIL import Image, ImageOps
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware
from torch.nn.functional import normalize

root = Path(__file__).resolve().parents[1]
app = FastAPI(docs_url=None, redoc_url=None)
app.add_middleware(
    TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"]
)
for d in ("static", "sample_data"):
    app.mount("/" + d, StaticFiles(directory=root / d))
camera_frames_dir = root.parent / "workbench/media/frames"
if camera_frames_dir.is_dir():
    app.mount("/camera_frames", StaticFiles(directory=camera_frames_dir))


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
        elif re.fullmatch(r"/camera_frames/C(?:0[1-9]|1[0-2])_[0-9]{2}\.jpg", src) and camera_frames_dir.is_dir():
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


def hist(im):
    a = np.array(im.resize((40, 40)).convert("HSV"), dtype=int)
    v = np.bincount(
        (a[:, :, 0] // 16 * 16 + a[:, :, 1] // 64 * 4 + a[:, :, 2] // 64).flatten(),
        minlength=256,
    )
    return torch.tensor(np.sqrt(v / v.sum()), dtype=torch.float32)


cache = {}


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


lex = (
    # Colors
    "白色:white 黑色:black 红色:red 蓝色:blue 黄色:yellow 绿色:green 灰色:gray 银色:silver 橙色:orange 紫色:purple 棕色:brown 粉色:pink 粉红:pink 咖啡色:brown 浅色:light_colored 深色:dark_colored "
    "红:red 黑:black 蓝:blue 白:white 黄:yellow 绿:green 粉:pink 橙:orange 紫:purple 棕:brown 灰:gray 银:silver 褐:brown "
    # Vehicles (overhead CCTV core vocabulary)
    "白色轿车:white_sedan_car 白色汽车:white_car 白色小车:white_car 白色货车:white_box_delivery_truck_on_road 白色面包车:white_van "
    "红色汽车:red_sedan_car_on_asphalt_road 红色轿车:red_sedan_car_on_asphalt_road 黑色汽车:black_car 黑色轿车:black_sedan_car 蓝色货车:blue_truck 黄色出租车:yellow_taxi "
    "白车:white_car 黑车:black_car 红车:red_car 蓝车:blue_car 出租车:taxi 的士:taxi "
    "小汽车:car 小轿车:sedan_car 轿车:sedan_car 汽车:car 小车:car 车辆:vehicles 车流:busy_road_traffic 车队:many_cars 停车场:parking_lot_with_cars 停车:parked_cars "
    "公交车:city_bus 公交:city_bus 大巴:bus 客车:bus "
    "厢式货车:white_box_truck 大货车:truck 货车:cargo_truck 卡车:truck 面包车:van 商务车:van "
    "三轮车:three_wheel_tricycle 电三轮:three_wheel_tricycle 电动自行车:electric_scooter 电动车:electric_scooter 电瓶车:electric_scooter 电摩:motor_scooter 摩托车:motorcycle 自行车:bicycle 单车:bicycle 骑车:cyclist_riding_bike 骑行:people_riding_scooters "
    # Pedestrians & attire
    "密集人群:dense_crowd_of_pedestrians 大客流:crowded_pedestrian_street 人群:crowd_of_people 很多人:many_pedestrians 行人:pedestrians_walking 路人:pedestrians 游客:tourists "
    "穿白衣:person_in_white_shirt 穿黑衣:person_in_black_clothes 穿红衣:person_in_red_jacket 穿蓝衣:person_in_blue "
    "外套:jacket 夹克:jacket 上衣:shirt 雨衣:raincoat 雨披:raincoat 衬衫:shirt 短袖:t-shirt T恤:t-shirt 卫衣:hoodie 大衣:coat 风衣:coat 裙:dress 牛仔裤:jeans 运动鞋:sneakers 帽:hat "
    "双肩背包:backpack 双肩包:backpack 背包:backpack 书包:backpack 背囊:backpack 包裹:parcel 纸箱:cardboard_box 纸盒:cardboard_box "
    "行李箱:suitcase 拉杆箱:suitcase 皮箱:suitcase 旅行箱:suitcase 箱包:luggage 行李:luggage 箱子:suitcase 手提包:handbag 挎包:shoulder_bag "
    "遮阳伞:umbrella 雨伞:umbrella 伞:umbrella 撑伞:umbrella 小狗:dog 狗:dog 锥:traffic_cone 条纹:striped "
    # Weather & adverse conditions (C10-C12 rain/snow)
    "雨雾:rainy_foggy_street_weather 雨天:rainy_street_with_umbrellas_and_wet_road 下雨:rainy_street_with_umbrellas 雨夜:rainy_street 雨中:rainy_street 积水:wet_rainy_street_reflection 雨:rainy_street_weather "
    "大雪:heavy_snowfall_winter_street_covered_in_snow 雪天:snowy_winter_street_covered_in_snow 下雪:heavy_snowfall_on_city_street 积雪:snow_covered_street 雪地:snow_covered_street 雪景:snowy_winter_street 雪:snowy_winter_street 冬天:winter_snow_street "
    # Public safety targets (C01-C09 positive scenes)
    "白色面具:person_wearing_white_full_face_mask 面具:person_wearing_white_full_face_mask 蒙面:person_wearing_full_face_mask 口罩:medical_mask "
    "大纸箱:person_carrying_huge_brown_cardboard_box 大包裹:person_carrying_large_brown_cardboard_box 抱纸箱:person_carrying_large_cardboard_box 快递箱:cardboard_box "
    "肢体冲突:people_fighting_and_pushing_physical_conflict 打架:people_fighting_and_shoving 推搡:people_pushing_and_fighting 冲突:physical_fight_conflict 斗殴:people_fighting "
    "老人倒地:elderly_person_fallen_lying_on_ground 倒地:person_fallen_lying_flat_on_ground 摔倒:person_fallen_lying_on_ground 晕倒:person_lying_unconscious_on_ground 老人:elderly_person 躺着:person_lying_on_ground "
    "手持长刀:person_holding_long_metal_knife_blade 长刀:person_holding_long_knife_blade 菜刀:person_holding_knife 刀具:long_knife_blade 持刀:person_holding_knife 刀:long_knife_blade "
    "电动车穿行:electric_scooter_riding_through_crowded_street 汽车闯入:car_driving_into_pedestrian_street 穿行:riding_through_crowd 聚集:crowd_gathering_in_plaza 围观:crowd_gathering "
    "红外套:person_wearing_bright_red_jacket 红衣:person_wearing_bright_red_jacket 蓝外套:blue_jacket 黄色行李箱:bright_yellow_rolling_suitcase 黄箱子:bright_yellow_rolling_suitcase 粉色雨伞:pink_umbrella 粉伞:pink_umbrella 绿色电动车:green_electric_scooter 绿电动车:green_electric_scooter "
    # Overhead street landmarks & scenes
    "十字路口:four_way_street_intersection 路口:street_intersection 斑马线:white_zebra_crosswalk 人行横道:zebra_crosswalk "
    "过街天桥:pedestrian_overpass_bridge 人行天桥:pedestrian_overpass_bridge 天桥:pedestrian_overpass_bridge 横幅:red_banner_on_bridge 标语:red_banner "
    "古风牌坊:traditional_chinese_archway_gate 老街牌坊:traditional_chinese_archway_gate 牌坊:chinese_archway_gate 门楼:chinese_archway_gate "
    "步行广场:open_paved_public_plaza 广场:open_paved_plaza 商业街:busy_commercial_street 步行街:pedestrian_shopping_street 商铺:street_shops 商店:shops "
    "商业连廊:indoor_shopping_mall_corridor 商场:indoor_shopping_mall 大厅:indoor_mall_corridor 连廊:indoor_mall_walkway 室内:indoor_mall "
    "行道树:green_street_trees 绿树:green_trees 树木:trees 树:trees 马路:city_road 车道:road_lanes 街道:city_street 人行道:sidewalk 阳光:bright_sunlight "
    "骑:riding 拖:pulling 拿:holding 穿:wearing"
)
words = dict(x.split(":") for x in lex.split())


def translate(q):
    if re.search("不|没|无|非|排除|除去|以外|除了|别带|并非", q):
        raise HTTPException(422, "暂不支持否定条件，请改写为需要查找的物品或颜色。")
    terms = re.findall("|".join(sorted(words, key=len, reverse=True)), q)
    if not set(terms) - set("穿骑拖拿"):
        raise HTTPException(422, "未识别到监控目标或场景词，可尝试：红外套、黄色行李箱、白色面具、大纸箱、雨天、大雪、肢体冲突、倒地、长刀、电动车等")
    # Deduplicate consecutive identical English phrases
    eng = []
    for t in terms:
        w = words[t].replace("_", " ")
        if not eng or eng[-1] != w:
            eng.append(w)
    desc = " ".join(eng)
    return desc


@lru_cache(128)
def overhead_phrase(desc: str):
    prompts = [
        f"a photo of {desc}",
        f"{desc}",
        f"close-up of {desc}",
    ]
    vecs = normalize(net.encode_text(clip.tokenize(prompts, truncate=True).to(device)).float(), dim=-1)
    return normalize(vecs.mean(0), dim=0).cpu()


@lru_cache(4)
def street_baseline():
    prompts = [
        "a busy street view",
        "overhead street surveillance photo",
        "urban road traffic scene",
    ]
    vecs = normalize(net.encode_text(clip.tokenize(prompts, truncate=True).to(device)).float(), dim=-1)
    return normalize(vecs.mean(0), dim=0).cpu()


@app.post("/search")
@torch.inference_mode()
def search(data: dict):
    with lock:
        mode = data["mode"]
        boxes = data.get("boxes", [None] * len(data["images"]))
        if mode not in ("文字", "衣物", "物品") or len(boxes) != len(data["images"]):
            raise HTTPException(422, "检索条件不正确")
        if not 0 < len(data["images"]) <= 160:
            raise HTTPException(422, "图库需 1 至 160 张")
        if mode == "文字":
            q = translate(data["query"][:150])
            vec = overhead_phrase(q)
            base_vec = street_baseline()
        else:
            vec, color, *q_hue = features(data["query"], mode, data.get("box"))
        scores = []
        for src, box in zip(data["images"], boxes):
            v, c, *hue = features(src, mode, box)
            if mode == "文字":
                sims = (v @ vec).tolist()
                base_sims = (v @ base_vec).tolist()
                # Per-crop background-debiased scoring: cancels generic street bias per quadrant so small targets pop
                diffs = [s - 0.55 * b for s, b in zip(sims, base_sims)]
                score = max(0.0, 0.45 * diffs[0] + 0.55 * max(diffs[1:]) + 0.16)
            else:
                score = float(v @ vec)
            if mode == "衣物":
                score /= 2
            if mode == "物品":
                score = (
                    0.75 * score
                    + 0.15 * float(c @ color)
                    + 0.10 * float(hue[0] @ q_hue[0])
                )
            scores.append(round(score * 100, 2))
        return dict(
            scores=scores,
            terms=(
                re.findall(
                    "|".join(sorted(words, key=len, reverse=True)), data["query"]
                )
                if mode == "文字"
                else []
            ),
        )


@app.post("/observe")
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


@app.post("/api/bundle")
def bundle(data: dict):
    import zipfile
    from fastapi.responses import Response

    items = data.get("items", [])
    if not 1 <= len(items) <= 10:
        raise HTTPException(422, "请选择 1 至 10 张图")
    buf = BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for i, item in enumerate(items, 1):
            im = read(item["src"])
            stamp = item.get("stamp", "")
            if not re.fullmatch(r"C(?:0[1-9]|1[0-2])_[0-9]{4}-[0-9]{2}-[0-9]{2}_[0-9]{4}", stamp):
                raise HTTPException(422, "抓拍时间无效")
            raw = BytesIO()
            im.save(raw, format="PNG")
            if buf.tell() + raw.tell() > 150_000_000:
                raise HTTPException(413, "文件太大，请分批导出")
            z.writestr(f"{i:02}_{stamp}.png", raw.getvalue())
    return Response(buf.getvalue(), media_type="application/zip")
