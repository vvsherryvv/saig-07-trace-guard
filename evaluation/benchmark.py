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
assert hits == 36
