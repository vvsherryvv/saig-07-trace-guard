from backend.app.algorithms.ranking import appearance_score


class Vector:
    def __init__(self, dot):
        self.dot = dot

    def __matmul__(self, other):
        return self.dot


def test_clothing_averages_two_histograms():
    assert appearance_score("衣物", (Vector(1.6), None), (None, None)) == 0.8


def test_item_weights_color_and_saturation():
    reference = (None, None, None)
    for idx, weight in enumerate((0.75, 0.15, 0.10)):
        candidate = tuple(Vector(float(i == idx)) for i in range(3))
        assert appearance_score("物品", candidate, reference) == weight
