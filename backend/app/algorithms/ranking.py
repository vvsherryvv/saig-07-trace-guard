"""Similarity scores before conversion to display percentages."""


def semantic_score(crops, query, baseline):
    # Subtract background similarity per crop before selecting a local maximum.
    pairs = zip((crops @ query).tolist(), (crops @ baseline).tolist())
    diffs = [s - 0.55 * b for s, b in pairs]
    return max(0.0, 0.45 * diffs[0] + 0.55 * max(diffs[1:]) + 0.16)


def appearance_score(mode, candidate, reference):
    v, color, *hue = candidate
    q, ref_color, *ref_hue = reference
    score = float(v @ q)
    if mode == "衣物":
        return score / 2
    return (
        0.75 * score
        + 0.15 * float(color @ ref_color)
        + 0.10 * float(hue[0] @ ref_hue[0])
    )
