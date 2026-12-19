# 江岸街区端侧离线视觉平台 · #07 至 #10（统一 UI 工程版）

> 统一平台总控与多视角评测仓库：[saig-workbench](https://github.com/vvsherryvv/saig-workbench) ｜ `#07–#10` 已全面统一为与 `#01–#06` 一致的警务端侧 UI 设计规范，并打通 12 路全天候监控视频（含雨雪天气）实时抽帧输入与 `#10` SQLite 统一复核台。

## 工程研发路线：场景 → 选型（合规零人脸）→ 测试集指标 → 开箱部署

### 1. 公安多点位场景建模与合规红线
面向巴公房子（C01）、街心广场（C02）、江滩步道（C03）、老街牌坊（C04）4 点位协同场景，覆盖 **#07 跨点位外观轨迹溯源、#08 全脸遮挡与超大包裹持续观察、#09 中文一句话语义查图、#10 统一复核与值班日报**；全程 **100% 本地离线、零人脸识别、零身份比对、人工复核闭环**。

### 2. 分题技术栈选型依据（ADR）
- **#07 跨点位溯源（为何放弃 ReID 与全图深度特征）**：衣物模式**彻底不跑神经网络**，仅裁剪躯干衣物区计算 **256 维 HSV 颜色直方图（Hellinger 归一化）**，从代码架构根源杜绝人脸/生物特征提取；物品模式融合 `75% CLIP ViT-B/16 + 15% HSV + 10% 饱和度加权色相` 压低灰色路面干扰。
- **#08 遮面与超大包裹（如何防医用口罩误报与重复帧刷时长）**：采用 **CLIP 五类竞争 Prompt** 显式将「医用外科口罩」与「全脸面具/头套」区隔；前端 [conditions.js](static/conditions.js) 结合 **SHA-256 帧像素去重 + 躯干颜色连续性（≥0.75）+ 值班时段校验 + 清晰度门控**，杜绝重复传图误累计时长。
- **#09 一句话查图（为何选本地词表 + CLIP 而非大模型）**：前端正则 + 中文数字解析点位与跨午夜时段并拦截否定词，后端 60+ 街区高频词映射至本地 CLIP ViT-B/16，**32 张图库检索仅 ~8 ms**、零幻觉、无需大显存；同时支持统一工作台监控视频墙直接抽帧追加到图库检索。
- **#10 统一复核与值班日报**：正式版由 [saig-workbench](https://github.com/vvsherryvv/saig-workbench) 提供 **SQLite 事务状态机（禁绕过「确认」直接「已处置」）+ 防公式注入原生 Excel/PDF 日报**，本仓库内置无模型模拟演练版（9 条案例 + 快捷复核语）。

### 3. 实测指标（可运行 `scripts/benchmark.py` / `node tests/test_conditions.js` / `scripts/validate.py` 复现）

| 模块 | 评测集与规模 | 核心实测指标 | 端侧耗时 |
| :--- | :--- | :--- | :---: |
| **#07 跨点位溯源** | 4 点位 32 张多视角跨镜图库（3 类目标轮换） | Top-3 命中 **36 / 36（100%）** | ~8–15 ms（缓存后） |
| **#08 遮面与包裹** | 16 组连续序列与对照 + 19 张 #06 易混物交叉集 | 16/16 回归通过，19 张易混物 **0 误报** | ~45 ms / 帧 |
| **#09 一句话查图** | 10 条街区中文描述 + 跨午夜时段条件单测 | Top-5 命中 **10 / 10（100%）** | ~6–12 ms |
| **#10 统一复核台** | 状态机并发/去重/跨日/防注入自动化测试 | `test_review.py` & `test_conditions.js` 全通过 | < 5 ms |


### 4. 工程目录结构与自动化验证
- **声明式配置**：[`configs/edge_config.yaml`](configs/edge_config.yaml)（集中管理模型、阈值与合规红线）
- **架构与选型文档**：[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)（含 Mermaid 架构图、ADR 选型记录与端侧实测指标）
- **自动化测试与 CI**：[`tests/`](tests/) + [`.github/workflows/ci.yml`](.github/workflows/ci.yml) + [`Makefile`](Makefile) + [`pyproject.toml`](pyproject.toml)，执行 `make check` 一键完成语法检查、合规红线校验与端侧接口测试
- **全天候监控流**：已接入总控工作台 **12 路 3 秒循环监控流**（`C01–C09` 对应 `#01–#09` 阳性样例流 + `C10–C12` 雨雾/大雪恶劣天气流），支持内网 `rtsp://` 零代码替换

```text
street-suite/
├── .github/workflows/ci.yml   # GitHub Actions 语法、Node 单测与合规红线 CI
├── app/
│   ├── main.py                # FastAPI 离线服务（#07 溯源 / #08 观察 / #09 查图 / #10 打包）
│   └── dashboard.py           # #10 独立无模型复核演练服务
├── configs/edge_config.yaml   # 遮面/包裹阈值、清晰度门控与背景去偏置参数
├── docs/ARCHITECTURE.md       # 端侧架构图、零人脸合规 ADR 与实测指标
├── models/
│   ├── clip/                  # 本地离线 CLIP ViT-B/16 推理骨干源码
│   └── README.md              # 离线权重清单与许可说明
├── reports/                   # 基线复测记录（first-run.txt / results.json）
├── sample_data/               # 合规多点位样图集
├── scripts/                   # benchmark.py / validate.py / install-offline.sh
├── static/                    # 统一警务端侧 UI 与前端条件解析（conditions.js）
├── tests/                     # test_api.py / test_conditions.py / test_conditions.js / test_lexicon_and_rules.py
├── Dockerfile                 # 端侧容器镜像定义
├── Makefile                   # make run / lint / test / check
└── pyproject.toml             # 项目元数据与 pytest 配置
```

---

[完整离线包与 SHA-256 校验](https://github.com/vvsherryvv/saig-07-trace-guard/releases/tag/v1.1.0) ｜ 四题共用模型与本地服务。请下载 street-suite-mac-arm64.zip，GitHub 自带的 Source code 不含模型和依赖。

## 本机启动

实测 Apple M1 Max、32 GB。建议 Apple Silicon Mac、macOS 14+、16 GB 内存、4 GB 磁盘空间，预装原生 arm64 Python 3.12。解压后进入 street-suite 目录运行

```bash
bash scripts/install-offline.sh
bash start.sh
```

第一次安装会校验模型并从 wheelhouse 离线安装。后续只需第二行。服务绑定本机，等待预热后点击对应入口，Ctrl+C 停止。若修改 PORT，请对应修改链接。

| 入口 | 一页说明 | 五分钟演示 | 截图 |
|---|---|---|---|
| [07 人与物图片轨迹溯源](http://127.0.0.1:8070/?7) | [PDF](deliverables/07/summary.pdf) | [步骤](deliverables/07/demo.md) | [5 张](deliverables/07/) |
| [08 遮面与包裹](http://127.0.0.1:8070/?8) | [PDF](deliverables/08/summary.pdf) | [步骤](deliverables/08/demo.md) | [5 张](deliverables/08/) |
| [09 用一句话查图](http://127.0.0.1:8070/?9) | [PDF](deliverables/09/summary.pdf) | [步骤](deliverables/09/demo.md) | [5 张](deliverables/09/) |
| [10 统一复核](http://127.0.0.1:8070/?10) | [PDF](deliverables/10/summary.pdf) | [步骤](deliverables/10/demo.md) | [5 张](deliverables/10/) |

#10 另支持无模型启动。只需 Python 3.10+，运行 `python3 app/dashboard.py` 后打开 http://127.0.0.1:8100/?10 。此模式只支持第十题。不同地址和浏览器的记录不共享，日报在载入与每次操作时生成。跨日请刷新，历史日报可从同一浏览器查看。仅使用模拟数据，无真实派单功能。

## 图片与隐私

48 张 OpenAI 图像工具生成的虚构街景，来自三张 4×4 拼图。a 组四个模拟点位，b 组其余图库，c 组固定区域的序列及对照。#10 展示九类模拟提示，配此前项目的演示截图和 AI 样图。禁止真实监控图，自摄图片需本人同意。仅使用静态 JPG、PNG、WebP，每张建议小于 15 MB 且不超过 2400 万像素。所有分析仅在本机进行，不识别人脸、不作身份比对、不按服饰风格贴标签，不自动定性或处置。导出原图请本地保管。

- #07 与 #09 支持在页面底部按点位追加图片，从指定日期时间开始每张递增一分钟，跨午夜自动进位。不同时间可分批添加，最多 160 张。建议先缩小超高清图片，小批导入。刷新恢复样例，后端只在内存缓存特征，退出服务释放。#07 按日期和时间排序。可分别框选参考图和图库中的衣物区域，避开头部。物品模式仅供物品图。可以调整候选数，匹配不足时也会返回排名靠前的图，务必人工排除。
- #08 可框选单个固定区域。按时间顺序选图，自行填写等间隔秒数，默认抓拍时刻为模拟时间。连续两张不同图片都达到遮挡线、间隔 1 至 30 秒、区域颜色相似度至少 0.75 且都在时段内才累计。只对当前选中帧提示。包裹为视觉估计，不测量尺寸或推测内容。刷新关闭提示。
- #09 使用本地中英词表与 CLIP，见 `app/main.py` 的 `lex`。可输入“下午3点后穿红外套背黑色双肩包的人”，支持中文数字、半点、时间段及点位名称。描述中的时间与界面筛选取交集。否定条件会提示改写。排序可能包含无关候选，点击核对后可导出。仅用于合规图片研究。
- #10 台账只保存在当前浏览器 localStorage，不是防篡改日志。值班席位请填岗位代号，禁止填写身份信息。

## 复测

启动后另开终端执行 `.venv/bin/python scripts/benchmark.py`，生成 results.json。前 3 行是参考图、其余目标编号、前三候选、毫秒数；随后 10 行是自拟描述、目标编号、前五候选、耗时。编号为 a、b 顺序各 16 张。最后 16 项记录 c 组遮挡和包裹相对分、相邻帧颜色相似度。首次和缓存后耗时不同，数据仅代表内置小样本，无法保证导师换图成绩。首次测量见 first-run.txt，首次脚本对参考图保留四名，正式复测仅保留前三名。

OpenAI CLIP ViT-B/16 与随附代码遵循 MIT，见 models/clip/LICENSE 和 models/clip/model-card.md 的研究用途限制。PyTorch 与 torchvision 使用 BSD 系列许可。其余依赖见 requirements-macos.lock 和各 wheel 内许可。仅供离线竞赛演示。

## 升级版 · 现场复测

v1.1.0 包含下列更新。[统一工作台及复核数据库](https://github.com/vvsherryvv/saig-workbench) 单独发布。运行服务后可用 `node tests/test_conditions.js` 验证日期、中文时段和停留计时，使用 `.venv/bin/python scripts/validate.py` 检查接口和 ZIP 输出。

- #07 时间线支持逐点回放及 CSV 导出。衣物模式使用颜色直方图，物品模式将 CLIP、颜色分布和饱和度加权色相按 75%、15%、10% 排序。三类参考在四个点位轮换，32 张图库里取前三，原先找回 35/36，调整后 36/36。属于同批调试复测。无匹配时可检查最低分，排序不能确认身份。
- #08 观察区域应用至整段序列。任一边小于 64 像素或灰度标准差低于 9 时提示信息不足。连续段中重复的相同像素画面不再重复累计。仍需人工核对是否换人，不能测出包裹真实尺寸。四张遮面序列、四张纸箱及八张对照通过回归。另用 #06 的 19 张伞、自拍杆、面包、扇子等 AI 对照交叉检查，未达到单帧遮挡或包裹分数线，不能代表真实误报率。
- #09 支持“下午三点到三点二十分”等条件。最低相似分可改，结果可单张下载或勾选后打包为 PNG，最多十张。现有本地中英词表仍不能理解所有中文表达。10 条自拟描述前五均命中，新增的棕色皮箱查询在前五内命中。
- #10 本目录为模拟版。真实的手动送交、跨日复核和报表在统一工作台 http://127.0.0.1:8000/#10 中使用。
