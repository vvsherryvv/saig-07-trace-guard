import threading
from functools import lru_cache

import torch
from torch.nn.functional import normalize

from models import clip

from ..core.paths import root

lock = threading.Lock()


@lru_cache(maxsize=1)
def runtime():
    """Load the local checkpoint only when an embedding is requested."""
    device = "mps" if torch.backends.mps.is_available() else "cpu"
    net, transform = clip.load(
        str(root / "models/ViT-B-16.pt"), device="cpu", jit=False
    )
    return net.to(device).eval(), transform, device


def encode(frames):
    net, transform, device = runtime()
    return normalize(
        net.encode_image(torch.stack([transform(f) for f in frames]).to(device)).float()
    ).cpu()


@lru_cache(128)
def phrase(s):
    net, _, device = runtime()
    return normalize(
        net.encode_text(clip.tokenize([s], truncate=True).to(device)).float()
    ).cpu()[0]
