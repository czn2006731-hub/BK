# 《小王子》建模素材与审核记录

2026-12-14 · **首轮 26/26 张已收录，待视觉审核**。另有 3 张早期参考图，共 29 张 PNG。编号图为二维概念图，实际 3D 模型、动画和游戏画面需单独验收。

## 星系与开场

| 画面 | 审核重点 |
| --- | --- |
| [09 · 八球同平面布局](09-star-system-layout-v1.png) | 从 B612 沿金色航路找到点灯人星、地理学家星和地球，检查星球间距与支路辨识度 |
| [10 · 游戏初始界面](10-opening-interface-v1.png) | B612 选中光圈、四颗扩展星的“规划中”标记、开始旅途与返回书架 |

## 八个世界

每行从左到右查看整球轮廓、玩家落脚位置和交互反馈。比赛主线可先看 **B612 → 点灯人星 → 地理学家星 → 地球**。

| 世界 | 整体视角 | 游玩视角 | 核心交互近景 |
| --- | --- | --- | --- |
| B612 | [01 · 三座火山与玫瑰](01-b612-overall-v3.png) | [11 · 走进家园](11-b612-gameplay-v1.png) | [12 · 给玫瑰浇水](12-b612-interaction-v1.png) |
| 国王星 | [02 · 王座与长袍](02-king-overall-v1.png) | [13 · 绕过袍边](13-king-gameplay-v1.png) | [14 · 移动反光板](14-king-interaction-v1.png) |
| 虚荣者星 | [03 · 高帽与舞台](03-vain-overall-v1.png) | [15 · 接近舞台](15-vain-gameplay-v1.png) | [16 · 转动花瓣镜](16-vain-interaction-v1.png) |
| 酒鬼星 | [04 · 瓶子围成的圈](04-drinker-overall-v1.png) | [17 · 观察环形足迹](17-drinker-gameplay-v1.png) | [18 · 重新立起路标](18-drinker-interaction-v1.png) |
| 商人星 | [05 · 账本与书桌](05-businessman-overall-v1.png) | [19 · 走向书桌](19-businessman-gameplay-v1.png) | [20 · 把星光引向花圃](20-businessman-interaction-v1.png) |
| 点灯人星 | [06 · 一盏路灯](06-lamplighter-overall-v1.png) | [21 · 黄昏走近灯柱](21-lamplighter-gameplay-v1.png) | [22 · 代班点灯，让点灯人休息](22-lamplighter-interaction-v1.png) |
| 地理学家星 | [07 · 巨书与地标](07-geographer-overall-v1.png) | [23 · 石阶与探索路线](23-geographer-gameplay-v1.png) | [24 · 把石拱草图放回地图](24-geographer-interaction-v1.png) |
| 地球 | [08 · 蓝白地球](08-earth-overall-v1.png) | [25 · 沙漠中的飞机修理点](25-earth-gameplay-v1.png) | [26 · 坐在麦田边等狐狸靠近](26-earth-interaction-v1.png) |

**审核提示**　14、16、20 号都画了用光照花的结果。比较这三张时，可分别检查能否看出国王星的空间限制、虚荣者失去聚光后的反应和商人星的星光分配选择。09、10 号用于确定布局，建模时以各星球单图核对道具外形与摆位。

## 早期参考图（不计入 26 张）

| 文件 | 内容 | 使用定位 |
| --- | --- | --- |
| [little-prince-character-turnaround-v1.png](little-prince-character-turnaround-v1.png) | 绿衣、金发、金色围巾的小王子正侧背三视图 | 当前角色建模方向；三视图细节仍需在实际建模时统一 |
| [b612-clay-world-study-v1.png](b612-clay-world-study-v1.png) | 首版 B612 场景与玫瑰、火山、树苗设计 | 保留材质和道具参考；其星球轮廓由圆球 v2 取代 |
| [b612-full-round-planet-v2.png](b612-full-round-planet-v2.png) | 完整圆球形 B612 | 当前星球造型基准：圆球完整展示、无平顶、无截面 |

所有图片均由内置图像生成工具制作。B612 的球形参考保留 v2，首轮全景使用 01 号 v3。早期提示词记录见 [planet-image-prompts-v1.json](planet-image-prompts-v1.json)，完整图号以本页为准。

## 后续命名与收录

- 保留版本号，后续定稿使用新文件名，避免覆盖已有审核记录。
- 3D 文件可按 `planet-lamplighter-v1.blend`、`planet-lamplighter-v1.glb` 等名称收录。
- 建模图与原始模型进入本目录不代表已在游戏加载；接入与性能另行验收。
- 运行时 GLB 交付至 `frontend-clean/assets/models/`。另见[美术方向](../docs/little-prince/ART_DIRECTION.md)、[玩法设计](../docs/little-prince/GDD.md)和[资产规范](../docs/little-prince/ASSET_PIPELINE.md)。
