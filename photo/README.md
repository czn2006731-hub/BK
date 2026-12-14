# 《小王子》建模素材与审核记录

更新：2026-12-14。用户已明确要求将本轮生成图片全部收录于本目录，因此 `photo/` 现在同时保存建模参考图和后续 3D 文件。运行时 GLB 仍交付至 `frontend-clean/assets/models/`。

## 已收录设计图

| 文件 | 内容 | 使用定位 |
| --- | --- | --- |
| [little-prince-character-turnaround-v1.png](little-prince-character-turnaround-v1.png) | 绿衣、金发、金色围巾的小王子正侧背三视图 | 当前角色建模方向；三视图细节仍需在实际建模时统一 |
| [b612-clay-world-study-v1.png](b612-clay-world-study-v1.png) | 首版 B612 场景与玫瑰、火山、树苗设计 | 保留材质和道具参考；其星球轮廓由圆球 v2 取代 |
| [b612-full-round-planet-v2.png](b612-full-round-planet-v2.png) | 完整圆球形 B612 | 当前星球造型基准：圆球完整展示、无平顶、无截面 |

三张图片均由本次对话中的内置图像生成工具生成，已从默认生成目录复制并核对 SHA-256 一致。图片是建模参考，并非已经制作完成的 GLB、骨骼或游戏截图。新增加的其他星球目前只有玩法与资产设计，尚无已批准图片。

## 后续命名与收录

- 保留版本号，后续定稿使用新文件名，避免覆盖已有审核记录。
- 3D 文件可按 `planet-lamplighter-v1.blend`、`planet-lamplighter-v1.glb` 等名称收录。
- 建模图与原始模型进入本目录不代表已在游戏加载；接入与性能另行验收。
- 星球任务与优先级见 [玩法设计](../docs/little-prince/GDD.md)，制作要求见 [资产规范](../docs/little-prince/ASSET_PIPELINE.md)。
