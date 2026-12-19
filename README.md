# 07 · 跨点位外观轨迹溯源

给定参考图，在抓拍图库中检索衣物或物品外观，按时间和点位组织候选轨迹，允许人工排除并导出。

[源码导读](#源码导读) · [系统架构](docs/ARCHITECTURE.md) · [接口与复测](docs/verification.md) · [样例数据](sample_data/) · [交付材料](deliverables/) · [模型清单](models/README.md)

![跨点位外观轨迹溯源演示](deliverables/07/07-1.png)

## 源码导读

| 环节 | 实现 |
| --- | --- |
| 颜色直方图 | [`backend/app/algorithms/color_histogram.py`](backend/app/algorithms/color_histogram.py) |
| 特征提取 | [`backend/app/algorithms/features.py`](backend/app/algorithms/features.py) |
| 相似度计算 | [`backend/app/algorithms/ranking.py`](backend/app/algorithms/ranking.py) |
| 检索服务 | [`backend/app/services/retrieval.py`](backend/app/services/retrieval.py) |
| 前端交互 | [`frontend/src/views/retrieval.js`](frontend/src/views/retrieval.js) |
| 回归测试 | [`tests/test_trace.py`](tests/test_trace.py) |

[后端入口](backend/app/main.py) 负责组装 FastAPI 服务。浏览器从 [前端入口](frontend/src/main.js) 加载交互逻辑，沿用 `/static` 资源地址，无需额外启动前端服务器。

衣物模式只使用局部 HSV 直方图。物品模式按 75% 视觉特征、15% 颜色直方图和 10% 饱和度加权色相排序。相似外观不能证明是同一人。

## 本地运行

建议使用 Python 3.12 和 Node.js 22。请在仓库根目录运行命令。模型权重未随 Git 源码分发，放在 `models/` 下。联网准备机可用 `bash scripts/download_models.sh` 获取并校验 `ViT-B-16.pt`。

```bash
make install
make dev
```

打开 [本地页面](http://127.0.0.1:8070/)。环境已就绪时可直接 `bash start.sh`。端口可通过 `PORT` 修改。

## 验证

- `make lint` 检查 Python 与 JavaScript 语法。
- `make test` 执行测试。[GitHub Actions](.github/workflows/ci.yml) 只运行无需模型的检查。
- `make benchmark` 复测本题。先启动服务。使用 32 张样图做 12 次查询，排除参考图自身，统计前三名中同类目标的命中数，分母为 36。

详见 [接口、评测条件与部署](docs/verification.md) 和 [开源许可](LICENSE)。

## 演示与兼容性

[五分钟演示](deliverables/07/demo.md) · [一页说明](deliverables/07/summary.pdf)

本仓库默认打开 #07，可单独启动。原导航 `/?7` 至 `/?10` 保留。其他页面按需从 [前端兼容目录](frontend/src/compat/) 加载，对应接口见 [后端兼容目录](backend/app/compat/)。外部帧库可选，独立试运行使用 `sample_data/` 下的静态样图。

[历史联测记录](evaluation/reports/) 包含多题数据。本题的复测口径见上文。样例结果不代表真实街区的准确率。
