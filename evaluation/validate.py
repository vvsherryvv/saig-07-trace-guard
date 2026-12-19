import io
import zipfile

import httpx

client = httpx.Client(base_url="http://127.0.0.1:8070", trust_env=False, timeout=90)
imgs = [f"/sample_data/{k}/{i:02}.png" for k in "ab" for i in range(1, 17)]


def run(mode, q):
    r = (
        client.post("/search", json=dict(mode=mode, query=q, images=imgs))
        .raise_for_status()
        .json()
    )
    return sorted(range(32), key=lambda i: -r["scores"][i])


hits = 0
for i in range(16):
    if i % 4 == 3:
        continue
    results = run("衣物" if i % 4 == 0 else "物品", imgs[i])
    results.remove(i)
    hits += sum(j < 16 and i % 4 == j % 4 for j in results[:3])
print("07", hits, 36)
for i in range(1, 17):
    r = (
        client.post("/observe", json={"src": f"/sample_data/c/{i:02}.png"})
        .raise_for_status()
        .json()
    )
    assert (
        r["quality"]
        and (r["mask"] >= 65) == (i <= 4)
        and (r["box"] >= 85) == (5 <= i <= 8)
    ), i
print("08 sequence 4 parcel 4 controls 8 OK")
for i, q in enumerate(
    "红外套黑背包 黄色行李箱 绿色电动车 粉色雨伞 橙色背包 绿色长裙 黄色雨衣 蓝色雨伞 白狗 纸箱 棕色皮箱".split()
):
    truth = set(range(i, 16, 4)) if i < 4 else {[16, 18, 20, 25, 30, 31, 19][i - 4]}
    assert truth.intersection(run("文字", q)[:5]), q
print("09 10 + suitcase OK")
r = client.post(
    "/api/bundle",
    json={"items": [dict(src=x, stamp="C01_2026-12-18_1512") for x in imgs[:2]]},
)
z = zipfile.ZipFile(io.BytesIO(r.content))
assert len(z.namelist()) == 2 and z.testzip() is None
print("ZIP OK")
