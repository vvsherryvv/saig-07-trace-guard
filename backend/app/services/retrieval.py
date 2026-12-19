import re

import torch
from fastapi import HTTPException

from ..algorithms.features import features
from ..algorithms.lexicon import translate, words
from ..algorithms.ranking import appearance_score, semantic_score
from ..algorithms.text_embedding import overhead_phrase, street_baseline
from ..infrastructure.clip_runtime import lock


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
                score = semantic_score(v, vec, base_vec)
            else:
                score = appearance_score(mode, (v, c, *hue), (vec, color, *q_hue))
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
