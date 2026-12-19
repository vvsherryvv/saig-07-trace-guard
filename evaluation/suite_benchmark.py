import json
import time
from pathlib import Path

import httpx

c = httpx.Client(base_url="http://127.0.0.1:8070", timeout=90, trust_env=False)
imgs = [f"/sample_data/{k}/{i:02}.png" for k in "ab" for i in range(1, 17)]
out = []


def test(mode, q, truth, n):
    start = time.perf_counter()
    r = (
        c.post("/search", json=dict(images=imgs, mode=mode, query=q))
        .raise_for_status()
        .json()["scores"]
    )
    top = sorted(range(32), key=lambda i: -r[i])
    if mode != "文字":
        top.remove(imgs.index(q))
    ids = [i + 1 for i in top[:n]]
    out.append([q, truth, ids, round((time.perf_counter() - start) * 1000)])
    print(out[-1], flush=True)


for i in range(3):
    test("衣物" if not i else "物品", imgs[i], [i + 5, i + 9, i + 13], 3)
for i, s in enumerate(
    "红外套黑背包 黄色行李箱 绿色电动车 粉色雨伞 橙色背包 绿色长裙 黄色雨衣 蓝色雨伞 白狗 纸箱".split()
):
    test(
        "文字",
        s,
        [list(range(i + 1, 17, 4)) if i < 4 else [17, 19, 21, 26, 31, 32][i - 4]][0],
        5,
    )
for i in range(1, 17):
    r = (
        c.post("/observe", json=dict(src=f"/sample_data/c/{i:02}.png"))
        .raise_for_status()
        .json()
    )
    p = r.pop("patch")
    r["similar"] = round(sum(a * b for a, b in zip(p, prev)), 2) if i > 1 else 0
    prev = p
    print(i, r)
    out.append(r)
json.dump(
    out,
    open(Path(__file__).parent / "reports/results.json", "w"),
    ensure_ascii=False,
    indent=2,
)
