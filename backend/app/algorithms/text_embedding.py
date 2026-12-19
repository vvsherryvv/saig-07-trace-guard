from functools import lru_cache

from torch.nn.functional import normalize

from models import clip

from ..infrastructure.clip_runtime import runtime


@lru_cache(128)
def overhead_phrase(desc: str):
    net, _, device = runtime()
    prompts = [
        f"a photo of {desc}",
        f"{desc}",
        f"close-up of {desc}",
    ]
    vecs = normalize(
        net.encode_text(clip.tokenize(prompts, truncate=True).to(device)).float(),
        dim=-1,
    )
    return normalize(vecs.mean(0), dim=0).cpu()


@lru_cache(4)
def street_baseline():
    net, _, device = runtime()
    prompts = [
        "a busy street view",
        "overhead street surveillance photo",
        "urban road traffic scene",
    ]
    vecs = normalize(
        net.encode_text(clip.tokenize(prompts, truncate=True).to(device)).float(),
        dim=-1,
    )
    return normalize(vecs.mean(0), dim=0).cpu()
