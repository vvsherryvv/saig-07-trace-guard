# 跨点位外观轨迹溯源 · 运行与复测

## HTTP 入口

| 方法 | 路径 | 代码 |
| --- | --- | --- |
| POST | `/api/bundle` | [routes](../backend/app/api/routes.py) |
| POST | `/search` | [routes](../backend/app/api/routes.py) |
| POST | `/observe` | [routes](../backend/app/api/routes.py) |
| GET | `/static/index.html` | [main](../backend/app/main.py) |
| GET | `/` | [main](../backend/app/main.py) |

[请求与断言示例](../tests/test_trace.py) · [全部测试](../tests/)

## 评测条件

先启动服务。使用 32 张样图做 12 次查询，排除参考图自身，统计前三名中同类目标的命中数，分母为 36。

衣物模式只使用局部 HSV 直方图。物品模式按 75% 视觉特征、15% 颜色直方图和 10% 饱和度加权色相排序。相似外观不能证明是同一人。

## 部署

本地端口为 `8070`。先按 [启动指南](../README.md) 准备模型。镜像从仓库根目录构建，`docker compose -f deploy/compose.yaml up --build` 仅将端口映射到本机。镜像包含构建时放入的本地模型，请按许可管理。

在已配置模型和依赖的环境中运行 `make check`。只有轻量测试通过时，不能据此认定完整推理可用。
