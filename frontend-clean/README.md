# Book Realm 精简前端

本目录是当前唯一前端主源。根目录不再保留第二份前端副本，后续修改应只在本目录进行；目录内保留界面、视觉效果、故事内容、存档、星轨、系统面板和探索人生。

## 目录

```text
frontend-clean/
├── index.html              页面入口
├── css/                    基础、系统面板、探索人生与 3D HUD 样式
├── js/                     业务脚本，以 index.html 加载顺序为准
├── js/world/               小王子 3D 状态、场景、交互物、控制器与编排
├── js/book-registry.js     书籍 ID、内容模式与初始状态的唯一清单
├── js/vendor/three/        Three.js r128 与后处理脚本（本地固定版本）
├── assets/                 游戏背景、六张书籍封面、11 个原型 GLB 与 2 个 Blender 导出模型
├── audio/bgm/bgm.mp3        当前使用的背景音乐
└── tests/                  资源、语法、故事与存档验证
```

## 使用

使用静态服务器将本目录作为站点根目录。可在仓库根目录运行 `python tools/preview-game.py` 并打开 http://127.0.0.1:8612/ 。本地预览禁用缓存。发布时同步更新 `index.html` 中关卡脚本和样式的版本号，避免旧状态脚本和新关卡混用。直接双击 HTML 时，浏览器可能阻止读取 GLB。需要接入原 JCEF 时，将 `BOOKEMU_FRONTEND` 指向本目录。

选书进入时由 `js/book-registry.js` 解析稳定的 `bookId`，并按 `mode` 分流：`arcs` 走手写故事弧（凡人修仙传），`segments` 走手写线性片段（沙丘），`ai` 走通用人生模拟。新建存档、人物面板、地点和境界都从该清单读取初始值，不再共用凡人修仙传的七玄门初始状态。

Three.js r128、EffectComposer、UnrealBloomPass 和 OrbitControls 已放在 `js/vendor/three/` 本地加载，星云与星座场景不再依赖 CDN；字体仍通过 Google Fonts 引入。AI、翻译、TTS 和在线社交仍需要相应服务，不能把本目录视为包含后端的完整离线程序。现有请求地址和协议没有在本次清理中重构：多数故事与语音接口使用 `localhost:8080`，探索人生沿用其原有地址选择逻辑，可通过脚本加载前设置 `window.BOOKEMU_SOCIAL_ORIGIN` 覆盖社交 origin。

## 已清理内容

以下为2026年11月精简工作记录；2026年12月新增的 3D 模块不包含在当时的脚本数量中。

- 不复制未被入口加载的 `carousel.js`、`social.js`、`social_test_half.js`、`social.css`。
- 不复制 Java/Node 后端、数据库、运行库、部署脚本和 `temp_upload` 重复副本。
- 仅保留实际引用的图片与 `bgm.mp3`，不复制 NCM、另一首背景音乐及本地预录语音。
- 删除没有调用或导出的旧背景、纹理、连线生成和探索进度函数，共 13 个。移除前检查了当前 HTML 和全部加载脚本中的名称引用。
- 删除未使用的 `_transEl` 变量、模块启动日志、本地降级调试日志，以及已注释停用的自动播放代码。保留错误日志与说明性注释。
- 保留当前 CSS 的覆盖顺序、动态类、全局事件入口和游戏辅助玩法，避免因静态搜索误删动态使用的内容。保留源代码排版，未进行压缩或混淆。

移除函数：

| 文件 | 函数 |
| --- | --- |
| `main.js` | `initStarsBackground`、`enterConstellation` |
| `constellation.js` | `rgbStr`、`generateDesertTexture`、`generateIceTexture`、`generateForestTexture`、`getGlowLineTexture`、`generateCloudTexture`、`generateSpiralGalaxyTexture`、`buildConnections`、`getExplorationProgress`、`setGameProgress` |
| `ai-service.js` | `_generateFallbackNarration` |

## 验证

本节原有测试结果为2026年11月历史记录，不代表小王子 3D 流程已验证。当前比赛重点、资产制作与待验收项见 [资产规范](../docs/little-prince/ASSET_PIPELINE.md)。

在本目录运行：

```powershell
node --test tests/verify.cjs
node tests/arc-engine.test.js
```

验证覆盖入口与加载顺序、本地资源完整性、交付脚本语法、书籍注册表、实际书籍数据、节点跳转、选择记录、保存恢复及槽位隔离。测试不访问远程服务。2026年11月22日在本目录执行结果：`node --test tests/verify.cjs` 6 个用例全部通过，`node tests/arc-engine.test.js` 通过；星云与星座画布在 1440×900 浏览器窗口下完成初始化。

未执行完整用户流程的浏览器 E2E、真实 AI/TTS/社交联调；像素采样只能证明渲染输出，不能代替视觉与交互验收。原项目的接口路径差异、历史截断和其他既有业务限制不属于本次清理修复范围。后续以本目录继续开发时，应补齐相应端到端测试，并避免与根目录同时维护同一份业务逻辑。

## 《小王子》学校比赛版本（2026年12月14日）

书籍 `romance.xiaoWangZi` 使用 `world-3d` 模式，入口接入 `js/world/` 的七个模块。登录后选择文学宇宙 → 小王子 → 开始旅程 → B612。当前星图仅开放 B612。存档在 B612 时，继续旅程会回到花园出生点并恢复选择结果。

B612 使用本地 Three.js r128 GLTFLoader 加载 `b612_scene.glb` 和 `little_prince_clay.glb`，失败时分别回退到几何体。WASD 移动，点击画面后用鼠标转向，也可以用 Q / R 转向。空格跳跃，E 互动，F 返回星图。触屏可滑动视角并使用屏幕按钮。按 T 切换目标，G 开始或停止带路，也可以点击左上角的目标与带路按钮。带路只负责行走，靠近后按 E 或触屏“互动”执行动作。

- 玫瑰照料：拿壶 → 泉眼装水 → 移开玻璃罩 → 浇花 → 分别搬两片挡风屏至金圈放下。放置时自动对齐迎风位置。
- 日落：选择日落，靠近躺椅坐下。天空由蜜橙色转至紫色，12 秒后记下一次日落。按 E、Esc 或点“起身”离开，之后可以再次观看。
- 望远镜：清除树根，再观察闪光。星图会标记点灯人的航路，第二关仍为制作中。树苗和火山保留现有对话选项。
- 存档：`WorldState.homeAction` 记录阶段、搬运中的屏、放置结果、航路与观景次数。`world-home.js` 在 `window.WorldHome` 注册模型控制和观景镜头。旧档保留浇花结果，未放的屏可以继续搬运。

[日落](../docs/little-prince/asset-previews/b612/sunset.png) · [浇水](../docs/little-prince/asset-previews/b612/watering.png) · [星图](../docs/little-prince/asset-previews/b612/runtime-map.png) · [关卡实机](../docs/little-prince/asset-previews/b612/runtime.png) · [移动端模拟](../docs/little-prince/asset-previews/b612/runtime-mobile.png)

3D 模式当前采用独立单存档和预设对话；平台多槽位、完整历史、命运星轨和运行时 AI/三语/TTS 不视为已在该模式完成。新版 [GDD](../docs/little-prince/GDD.md) 规划 B612、点灯人、地理学家与地球四颗比赛星球及四颗扩展星球，增加单灯代班、地图探索和关系任务；它们尚未写入业务代码。[美术方向与初始排版](../docs/little-prince/ART_DIRECTION.md) 统一完整圆球、八球球心同平面与首轮 26 张视觉审核图的要求。

`photo/` 位于仓库根目录，按用户最新要求保存建模参考图及后续 3D 文件；[图片清单](../photo/README.md)列出首轮 26 张审核图和 3 张早期参考图。现有原型结构检查命令为在仓库根目录运行 `node tools/models/verify-glb.js`，2026年12月14日 13/13 通过；检查范围不含视觉、动作及游戏 E2E。
