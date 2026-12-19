import numpy as np
import torch


def hist(im):
    a = np.array(im.resize((40, 40)).convert("HSV"), dtype=int)
    v = np.bincount(
        (a[:, :, 0] // 16 * 16 + a[:, :, 1] // 64 * 4 + a[:, :, 2] // 64).flatten(),
        minlength=256,
    )
    return torch.tensor(np.sqrt(v / v.sum()), dtype=torch.float32)
