# B612 星球 Blender 建模方案

版本 v1.1 · 2026-12-14 · B612 已有制作记录与开放玩法资产增补

配套：[美术方向](ART_DIRECTION.md) 第 1 节 B612、[资产规范](ASSET_PIPELINE.md)、[玩法设计](GDD.md) 5.1、[B612 概念图](../../photo/01-b612-overall-v3.png)。

本文只定义 B612。其余七颗星球沿用同一流程，不并入本轮。

> 已有制作采用 Blender 5.3.1 后台 bpy，同时交付小王子，无需插件连接。原方案和第 9 节制作证据保留。最新开放资产要求见第 12 节与 [开放详设](OPEN_WORLD_DESIGN.md)，静态模型完成不代表开放交互完成。

## 1. 原建模通道记录

| 项 | 事实 |
| --- | --- |
| 控制通道 | [tools/blender/bridge.js](../../tools/blender/bridge.js) 已就绪，TCP 直连 Blender 插件（默认 127.0.0.1:9876） |
| 连通状态 | `node tools/blender/bridge.js ping` → `ECONNREFUSED`。**Blender 未启动或插件未 Connect，建模无法开始** |
| 插件 | [tools/blender/addon.py](../../tools/blender/addon.py)（MCP for Blender v2.3），需在 Blender 内安装并启用 |
| 产出目录 | `tools/blender/out/` 目前为空，无任何历史模型 |
| 现有运行时资产 | `frontend-clean/assets/models/planet_b612.glb`：13,152 三角面，仅「球体 + 4 个陨坑 + 3 块石头」，**缺火山、玫瑰、玻璃罩、椅子、浇水壶、挡风屏、望远镜、树苗** |

以下插件安装步骤属于最初通道设想。已有后台 bpy 通道可继续制作，无需用户重新安装插件或先连接 bridge。

1. 安装 Blender 4.x
2. 偏好设置 → 插件 → 安装 → 选 `tools/blender/addon.py` → 勾选启用
3. 侧栏 `N` → 「MCP for Blender」→ **Connect**
4. 使用 bridge 时以 ping 检查该通道；后台 bpy 路线不依赖该结果。

## 2. 交付物定义

| 交付物 | 路径 | 说明 |
| --- | --- | --- |
| 源文件 | `photo/b612/b612_master_v1.blend` | 完整场景，可再次编辑；随版本收录 |
| 运行时模型 | `frontend-clean/assets/models/b612_scene.glb` | GLB 2.0，内嵌材质，供 Three.js r128 加载 |
| 分件导出 | `frontend-clean/assets/models/b612/`（可选） | 交互件单独 GLB：`rose.glb`、`telescope.glb` 等 |
| 验收截图 | `docs/little-prince/asset-previews/b612/` | 四视角 + 游戏镜头 |
| 制作记录 | 本文第 9 节表格追加 | 制作方式、日期、面数、验收状态 |

**分层原则**（ASSET_PIPELINE §4 第 4 条）：球体、角色、每个道具必须是**独立对象**，不得合并成一个不可拆分的 mesh。交互件要有可单独控制动画与显隐的节点。

## 3. 比例与坐标

| 项 | 取值 |
| --- | --- |
| 单位 | 1 Blender 单位 = 1 米 |
| 星球形态 | 完整封闭圆球，三轴尺度一致；不压扁、不切平、不半球 |
| 球体半径 | **10 单位**（建议值，见下） |
| 角色身高 | 1.6 单位（小王子 GLB 现状 1.601） |
| 星球原点 | 球心 |
| 道具原点 | 底部中心，沿球面法线放置（局部 +Z 指向球心外） |
| 坐标系 | Blender Z-up → 导出 GLB 自动转 Y-up，不需要手工旋转 |

**决策 D1（已确认：半径 10）**

- 概念图中角色身高 / 球直径 ≈ 0.22，按 1.6m 角色推算球半径约 3.6m，放不下玫瑰、火山与两片挡风屏，绕球行走也会失去空间感。
- 取半径 **10**（角色:直径 = 1:12.5），略小于概念图观感但保留可玩空间。
- 接入时同步修改前端 `B612_RADIUS`（[world-scenes.js](../../frontend-clean/js/world/world-scenes.js#L6)）与碰撞代理半径，各一行。

## 4. B612 部件清单与建模手法

依据 [ART_DIRECTION.md](ART_DIRECTION.md#L28-L55) 与概念图。总面数目标 ≤ 40,000 三角面。

| # | 对象命名 | 内容 | 建模手法 | 面数预算 |
| --- | --- | --- | --- | --- |
| 1 | `B612_Planet` | 暖沙黄球体 + 手捏起伏 + 局部浅洼 | UV Sphere 128×64 → Displace（Clouds，strength 0.06，size 1.2）；再叠一层 Voronoi 位移（strength 0.015）做指尖压痕；轮廓偏差 ≤ 1% | 16,000 |
| 2 | `B612_Volcano_A/B/C` | 三座火山，两座冒烟带暖光，一座灰暗 | 圆柱体 → 顶部 Inset 内收 → 向内向下挤出成火山口 → 倒角软化边缘；沿球面法线定向；底座略埋入球面 | 3 × 1,600 |
| 3 | `Rose` | 正红玫瑰 | 花瓣：8 层、每层 5 片弯曲面片（平面 + Simple Deform Bend + Solidify 0.006）；茎用贝塞尔曲线 + Bevel；3 片叶 | 2,600 |
| 4 | `RosePot` | 陶土花盆与土面 | 圆柱 + 倒角；土面用平面 + 噪声位移 | 500 |
| 5 | `RoseDome` | 玻璃罩（独立对象） | 上半球（UV Sphere 切半）+ 底部圆柱基座；基座陶土色、罩体玻璃 | 1,200 |
| 6 | `Chair` | 粉白条纹躺椅 | 木框：立方体倒角；布面：平面 + Solidify 0.02 + 轻微波浪；条纹用程序化 Wave 纹理 | 1,200 |
| 7 | `WateringCan` | 灰蓝浇水壶 | 圆柱壶身 + 锥形壶嘴 + 环形提手（Torus 切半） | 900 |
| 8 | `Windbreak_L/R` | 两片条纹挡风屏 | 木桩（圆柱 ×2）+ 布面（平面 + Solidify），条纹同椅子 | 2 × 700 |
| 9 | `Telescope` | 三脚望远镜 | 三根圆柱腿 + 镜筒（圆柱）+ 两道箍环 + 目镜小圆柱 | 1,400 |
| 10 | `BaobabSprout` | 猴面包树苗 | 陶土色球根（球体 + 上窄下宽）+ 5 片厚叶（平面挤出 + Solidify 0.01） | 800 |
| 11 | `Rock_01..05` | 小石块 | Icosphere subdiv 2 + 随机缩放 + 平滑 | 5 × 120 |
| 12 | `Grass_01..06` | 草簇 | 3–5 片弯曲薄面片 | 6 × 60 |
| 13 | `Sky_Backdrop` | 星空背景 | **仅用于验收截图，不导出 GLB**（运行时用 Three.js 星空） | — |

合计预算约 30,600 三角面，低于 40,000 上限。

**球面摆放方位**（相对球心，+Z 为球顶，-Y 为默认前方）：

| 对象 | 方位 | 说明 |
| --- | --- | --- |
| 火山 A/B/C | 球顶后方，方位角 200°–340°，仰角 35°–50° | 三座高低错落，形成剪影 |
| 玫瑰 + 玻璃罩 | 球顶前偏左，仰角 ~55° | 与主角出生点正对 |
| 椅子 | 玫瑰左侧，朝向地平线 | 日落观赏位 |
| 浇水壶 | 玫瑰右侧 | 触手可及 |
| 挡风屏 ×2 | 玫瑰下方左右 | 可搬到迎风侧 |
| 望远镜 | 右侧中部 | 树根遮挡点位加 `Roots_Telescope` |
| 猴面包树苗 | 前方偏右 | 日常行走路线附近 |
| 石块 / 草簇 | 分散 | 不遮挡主视觉 |

## 5. 材质方案（关键约束）

黏土统一质感：`Metallic 0`，`Roughness 0.88–0.95`，`Subsurface 0.06`（radius 0.08），高频 `Noise → Bump`（strength 0.08，scale 40）模拟手捏颗粒。

**重要限制：glTF 导出只保留 Principled BSDF 的可映射参数，程序化节点（Noise/Bump/Voronoi）不会被导出。** 因此分两档：

| 档 | 做法 | 优缺点 |
| --- | --- | --- |
| **A（第一版采用）** | 纯色 Principled + 顶点色轻微明暗变化 | 快速可跑，风格成立；缺颗粒细节 |
| B（后续增强） | UV 展开 → 烘焙 baseColor / normal / roughness → 贴图内嵌 GLB | 更还原概念图；需额外 UV + bake 工时 |

玻璃罩单独处理：`Transmission 1.0`、`IOR 1.45`、`Roughness 0.05`，导出时材质混合模式设为 `BLEND`，并核对 Three.js 侧渲染顺序，确保玫瑰不被吞掉。

统一色板（取自概念图与 ART_DIRECTION）：

| 用途 | 色值 |
| --- | --- |
| 沙黄地表 | `#E3A855` / `#D99A45` |
| 火山岩灰 | `#8C7A6B`，口内暖光 `#FF8A3D`（Emission） |
| 玫瑰红 | `#C8232C` |
| 茎叶绿 | `#6E8F4A` |
| 陶土 | `#C98A63` |
| 木色 | `#A9764F` |
| 布料条纹 | `#F0DCC8` / `#E4A69A` |
| 玻璃 | 白，Transmission 1.0 |

## 6. 执行阶段（里程碑）

每个阶段我会：写 `bpy` 脚本 → `bridge.js exec-file` 执行 → `bridge.js shot` 截图 → 看图修 → 进入下一阶段。脚本全部**幂等**（开头先删除同名对象，可重复运行）。

| 阶段 | 内容 | 通过标准 |
| --- | --- | --- |
| **M0 环境** | 装插件、Connect、`ping` | 返回 `ok` |
| **M1 灰盒** | 球体 + 三个锥体 + 方块占位件，按第 4 节方位摆放 | 四分之三视角截图：球体圆、三火山剪影清晰、占位件不重叠 |
| **M2 地形** | 球体位移细化 + 火山精模 + 石块草簇散布 | 轮廓仍为正圆（正交视图测量偏差 ≤ 1%）；火山口形态可辨 |
| **M3 主体件** | 玫瑰 + 花盆 + 玻璃罩 + 椅子 + 浇水壶 + 挡风屏 + 望远镜 + 树苗 | 逐件截图确认形状、比例、朝向；每件独立对象 |
| **M4 材质** | 统一黏土材质、色板、玻璃、火山口发光 | 渲染截图与概念图色板一致 |
| **M5 灯光与验收图** | 暖色主光 + 冷色补光 + 星空背景 | 四视角（正/侧/背/四分之三）+ 游戏镜头，共 5 张 |
| **M6 拆层与导出** | 应用变换、检查原点与命名、设 GLB 导出选项 | `b612_scene.glb` 生成，材质数与节点数符合预期 |
| **M7 接入** | 替换 `planet_b612.glb`，同步 `B612_RADIUS`、碰撞代理、加载路径 | 浏览器能加载；球面移动、相机、落地无异常；控制台无 404 |

M1 通过后即可让你看第一张灰盒图，之后每阶段结束都给截图确认，不闷头做到最后。

## 7. 脚本目录与命名

```
tools/blender/scripts/
  00_env_check.py        # 环境自检：Blender 版本、插件、当前场景
  01_b612_greybox.py     # M1 灰盒
  02_b612_terrain.py     # M2 球体与火山
  03_b612_props.py       # M3 主体道具
  04_b612_materials.py   # M4 材质
  05_b612_lighting.py    # M5 灯光与验收截图
  90_b612_export.py      # M6 导出 GLB
```

对象命名一律 `B612_` / 语义名（`Rose`、`Telescope`）前缀，全部用英文 + 下划线，便于前端按名字取节点。中文名只进材质与注释。

## 8. 导出与接入规范

- 导出：`bpy.ops.export_scene.gltf(export_format='GLB', use_selection=False, export_apply=True, export_yup=True)`
- 包含 UV（若走 B 档烘焙）、不带骨骼与动画（第一版静态；动画第二轮）
- 接入步骤（ASSET_PIPELINE §8）：
  1. `index.html` 确认已引入 `GLTFLoader.js`（当前未见引入，需先补）
  2. 加载 `b612_scene.glb`，替换运行时几何体
  3. 交互点 ID / 触发半径 / 选择规则**保持不变**（`b612_rose`、`b612_baobab`、`b612_volcano`、`b612_telescope`）
  4. 碰撞仍用球体代理，半径与建模半径一致
  5. 加载失败回退现有程序化模型；移出场景时释放 geometry / material / texture

## 9. 验收与记录

2026-12-14 · v1 · 可编辑源文件已复开，GLB 已回读，视觉待审核。B612 和主角已接入网页，保留原四处交互和选择存档。

| 源文件 | GLB | 三角面 | 顶点 | 材质 | 节点 | 含分件的尺寸 X × Y × Z（GLB，米） |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| [B612 合景](../../photo/b612/b612_master_v1.blend) | [星球与道具](../../frontend-clean/assets/models/b612_scene.glb) | 34,832 | 18,040 | 21 | 247 | 20.003 × 21.080 × 20.267 |
| [小王子](../../photo/b612/little_prince_v1.blend) | [独立角色](../../frontend-clean/assets/models/little_prince_clay.glb) | 11,672 | 5,984 | 16 | 85 | 0.872 × 1.597 × 0.528 |

球体封闭，三轴直径差约 0.004 米。角色脚底 Y=0，正面朝 −Z。合景保留角色，星球 GLB 排除角色、镜头和灯光。角色采用分件父子层级，未绑定骨骼或制作动画。黏土颗粒使用 Blender 程序化凹凸，GLB 保留基础材质和顶点色。网页采用透明薄层近似玻璃。已在独立 Edge 会话验证登录选书、星图降落、玫瑰对话与存档、移动跳跃、重入和资源失败回退。未做真机性能测试。见 [网页截图](asset-previews/b612/runtime.png) 和 [触屏模拟](asset-previews/b612/runtime-mobile.png)。

[整球](asset-previews/b612/orbit.png) · [正面](asset-previews/b612/front.png) · [侧面](asset-previews/b612/side.png) · [背面](asset-previews/b612/back.png) · [火山口](asset-previews/b612/summit.png) · [模拟游玩镜头](asset-previews/b612/game.png) · [玫瑰近景](asset-previews/b612/garden.png) · 角色 [正面](asset-previews/b612/prince-front.png) / [侧面](asset-previews/b612/prince-side.png) / [背面](asset-previews/b612/prince-back.png)

在仓库根目录执行以下命令可重建。前两条会覆盖本版同名源文件、GLB 与渲染图，手工修改后请另存。第三条回读两个 GLB 并同步清单。

```text
blender -b --factory-startup --python-exit-code 1 -P tools/blender/scripts/04_clay_studio.py -- prince
blender -b --factory-startup --python-exit-code 1 -P tools/blender/scripts/04_clay_studio.py -- world
blender -b --factory-startup --python-exit-code 1 -P tools/blender/scripts/04_clay_studio.py -- check
node tools/models/verify-glb.js
```

| 层次 | 标准 |
| --- | --- |
| 文件 | GLB 可被 `tools/models/verify-glb.js` 解析（该脚本当前仅支持 POSITION/NORMAL + uint32 索引，含 UV/贴图的 GLB 需先扩展校验） |
| 数据 | 面数、材质数、尺寸、节点数写入第 2 节表格 |
| 视觉 | 四视角 + 游戏镜头与 [01-b612-overall-v3.png](../../photo/01-b612-overall-v3.png) 对照：圆球轮廓、三火山剪影、玫瑰为视觉中心 |
| 形态 | 正交前视图球体轮廓为圆，直径三轴偏差 ≤ 1% |
| 接入 | 浏览器加载成功，球面移动 / 相机 / 落地 / 四个交互点全部正常 |

## 10. 风险与对策

| 风险 | 对策 |
| --- | --- |
| Blender 未安装或插件未 Connect | 阻塞项，M0 不通过不进入 M1 |
| 程序化材质导出 GLB 后丢失 | 第一版用纯色 + 顶点色；细节靠几何而非贴图 |
| 半径 10 与前端 14 不一致 | 按 D1 决策，改动集中在两个常量 |
| 玻璃罩在 Three.js 里排序异常 | 玻璃单独材质、单独对象；必要时前端设 `depthWrite: false` |
| 球体位移导致轮廓不圆 | Displace strength 上限 0.06，位移后测量包围盒三轴偏差 |
| 面数超预算 | 对石块草簇用实例化；超限时对球体加 Decimate |

## 11. 原建模轮次范围

该段记录最初 B612 静态制作范围，之后已追加小王子。最新用户要求为全面展开开放玩法并编辑文档，本次未制作新网格或修改游戏代码。后续制作按开放详设阶段执行，静态轮次范围不限制新增搬运、跳跃与角色互动。

## 12. 开放 B612 的资产改造

场景初始布局仅为出生时布置，交互后由保存的世界姿态驱动。椅子、罩子、水壶、屏风、望远镜和石块不能烘焙进球体。玫瑰、根土与花盆采用可重挂接层级，移栽不能复制植株。跨球面搬运使用局部坐标和四元数，接地由物理支撑确定。

| 分件 | 新增或校准 | 完成行为 |
| --- | --- | --- |
| 椅子 | 坐点、双手抓点、底部与站立面代理 | 三个自由地点摆放、坐起、追日落与登高 |
| 小王子 | 抓握、搬运、推拉、坐起、跳跃落地与园艺表现 | 模型动作与碰撞移动一致，无穿椅或弹飞 |
| 玫瑰、玻璃罩 | 花瓣与茎叶响应、覆盖体积、独立抓点 | 盖揭、挡风、情境回应与自由转移 |
| 花盆与根土 | 新增容器、握点、植株挂接与水分区域 | 协商移栽、中断恢复、搬运和移回 |
| 水壶与屏风 | 出水点、水量表现、屏风折叠轴与面板 | 空满重量、浇水与按真实朝向挡风 |
| 望远镜 | 底座、旋转轴、镜筒和目镜锚点 | 换位置仍可观星，遮挡按实际视线计算 |
| 石块、宽板和草簇 | 独立实例 ID、支撑与可变状态 | 堆叠、跳跃、拨动和移栽 |
| 地表、火山与工具 | 局部高度增量、清扫面与热源 | 浅挖填、种植和清扫，保持完整球形 |
| 毛虫、茧与蝴蝶 | 新增有限形态与植物连接 | 按生态状态展示，暂停和离线冻结 |

拆件后重新统计包围盒、材质、draw calls、面数与实际碰撞表现，不能使用静态轮次的总面数宣称开放场景通过。验收对应 OW-01–20，完整 B612 在 OW-B3 交付，现有模型可渐进复用。
