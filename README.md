# #07 人与物图片轨迹溯源

[本题一页说明](deliverables/07/summary.pdf) · [演示步骤](deliverables/07/demo.md) · [本地入口](http://127.0.0.1:8070/?7)

![看板](deliverables/07/07-2.png)

# 江岸街区离线工作台 · #07 至 #10

[完整离线包与 SHA-256 校验](https://github.com/vvsherryvv/saig-07-trace-guard/releases/tag/v1.0.0) ｜ 四题共用模型与本地服务。请下载 street-suite-mac-arm64.zip，GitHub 自带的 Source code 不含模型和依赖。

## 本机启动

实测 Apple M1 Max、32 GB。建议 Apple Silicon Mac、macOS 14+、16 GB 内存、4 GB 磁盘空间，预装原生 arm64 Python 3.12。解压后进入 street-suite 目录运行

```bash
bash install-offline.sh
bash start.sh
```

第一次安装会校验模型并从 wheelhouse 离线安装。后续只需第二行。服务绑定本机，等待预热后点击对应入口，Ctrl+C 停止。若修改 PORT，请对应修改链接。

| 入口 | 一页说明 | 五分钟演示 | 截图 |
|---|---|---|---|
| [07 人与物图片轨迹溯源](http://127.0.0.1:8070/?7) | [PDF](deliverables/07/summary.pdf) | [步骤](deliverables/07/demo.md) | [5 张](deliverables/07/) |
| [08 遮面与包裹](http://127.0.0.1:8070/?8) | [PDF](deliverables/08/summary.pdf) | [步骤](deliverables/08/demo.md) | [5 张](deliverables/08/) |
| [09 用一句话查图](http://127.0.0.1:8070/?9) | [PDF](deliverables/09/summary.pdf) | [步骤](deliverables/09/demo.md) | [5 张](deliverables/09/) |
| [10 统一复核](http://127.0.0.1:8070/?10) | [PDF](deliverables/10/summary.pdf) | [步骤](deliverables/10/demo.md) | [5 张](deliverables/10/) |

#10 另支持无模型启动。只需 Python 3.10+，运行 `python3 dashboard.py` 后打开 http://127.0.0.1:8100/?10 。此模式只支持第十题。不同地址和浏览器的记录不共享，日报在载入与每次操作时生成。跨日请刷新，历史日报可从同一浏览器查看。仅使用模拟数据，无真实派单功能。

## 图片与隐私

48 张 OpenAI 图像工具生成的虚构街景，来自三张 4×4 拼图。a 组四个模拟点位，b 组其余图库，c 组固定区域的序列及对照。#10 展示九类模拟提示，配此前项目的演示截图和 AI 样图。禁止真实监控图，自摄图片需本人同意。仅使用静态 JPG、PNG、WebP，每张建议小于 15 MB 且不超过 2400 万像素。所有分析仅在本机进行，不识别人脸、不作身份比对、不按服饰风格贴标签，不自动定性或处置。导出原图请本地保管。

- #07 与 #09 支持在页面底部按点位追加图片，从指定时间开始每张递增一分钟。不同时间可分批添加，最多 160 张。建议先缩小超高清图片，小批导入。刷新恢复样例，后端只在内存缓存特征，退出服务释放。#07 同日检索，待比对衣物请预先居中对齐，使取样框只含衣物，不含头部。物品模式仅供物品图。可以调整候选数，匹配不足时也会返回排名靠前的图，务必人工排除。
- #08 单个固定中心区域。按时间顺序选图，自行填写等间隔秒数，默认抓拍时刻为模拟时间。连续两张不同图片都达到遮挡线、间隔 1 至 30 秒、区域颜色相似度至少 0.75 且都在时段内才累计。只对当前选中帧提示。包裹为视觉估计，不测量尺寸或推测内容。刷新关闭提示。
- #09 使用本地中英词表与 CLIP，见 main.py 的 lex。可输入“下午3点后穿红外套背黑色双肩包的人”，支持阿拉伯数字时刻和点位名称。时间区间请使用界面筛选。排序可能包含无关候选，点击核对后可导出。仅用于合规图片研究。
- #10 台账只保存在当前浏览器 localStorage，不是防篡改日志。值班席位请填岗位代号，禁止填写身份信息。

## 复测

启动后另开终端执行 `.venv/bin/python benchmark.py`，生成 results.json。前 3 行是参考图、其余目标编号、前三候选、毫秒数；随后 10 行是自拟描述、目标编号、前五候选、耗时。编号为 a、b 顺序各 16 张。最后 16 项记录 c 组遮挡和包裹相对分、相邻帧颜色相似度。首次和缓存后耗时不同，数据仅代表内置小样本，无法保证导师换图成绩。首次测量见 first-run.txt，首次脚本对参考图保留四名，正式复测仅保留前三名。

OpenAI CLIP ViT-B/16 与随附代码遵循 MIT，见 clip/LICENSE 和 clip/model-card.md 的研究用途限制。PyTorch 与 torchvision 使用 BSD 系列许可。其余依赖见 requirements-macos.lock 和各 wheel 内许可。仅供离线竞赛演示。
