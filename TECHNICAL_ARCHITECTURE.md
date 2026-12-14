# Book Realm 技术与架构文档

版本 1.3 · 2026年12月14日 · 历史平台架构与开放玩法专项目标

Book Realm 当前由原生 Web 界面、JCEF 桌面程序、手写 Java HTTP 服务和独立 Spring 社交服务组成。后续沿用这些技术，先统一状态与接口，再逐步收敛历史实现。需求约束见 [PRD](PRD.md)，实施阶段见 [Roadmap](ROADMAP.md)，开发门禁见 [编码规则](CODING_RULES.md)。

## 1 代码范围与构建事实

### 2026年12月14日《小王子》专项补充

比赛优先使用现有 Three.js r128 网页版本。3D 入口位于 `frontend-clean/index.html` 的 `game-world-screen`。world 模块包含状态、markers、场景、角色控制、home 与 main，另有星图脚本。状态模块维护进度，场景加载资源，控制器负责移动与相机，home 组织 B612 原型交互，main 串联 HUD 和生命周期。详细约束见 [资产规范](docs/little-prince/ASSET_PIPELINE.md)。

当前入口已加载本地 GLTFLoader，B612 场景与绿衣小王子分别加载新增 GLB，运行时几何体提供失败回退。11 个程序化 GLB 为较早资源基线，新增资源单独记录。静态加载、携带和日落镜头原型与完整开放交互分别验收。Godot 迁移不属于本次文档工作。

3D 存档当前使用 `bookemu_world_xiaowangzi_v1` 单键，入口参数尚未建立平台槽位隔离。预设对话与五项状态不能视为已经接入 ArcEngine、完整历史、命运星轨或运行时 AI/三语/TTS 链路；这些需要独立适配和验收。按用户最新指示，`photo/` 收录[建模参考图](photo/README.md)与后续 3D 文件，运行时资产仍从前端目录交付。

新版 [GDD](docs/little-prince/GDD.md)与 [开放详设](docs/little-prince/OPEN_WORLD_DESIGN.md)先规划完整 B612，再复用至四世界，最终扩展八世界。新增自由搬物、支撑跳跃、真实追日落、情境关系、移栽、浅地形与生态均待实现。外观沿用完整圆球和八球同平面展示。技术职责与存档目标见第 5.4 节，旧 v1 数据备份迁移，不伪造新版动作经历。

以下原有平台架构、后端目录清单和测试数据主要记录2026年11月环境。当前精简工作区未附带所述 Java/Node 后端，不能把历史清单视为本目录现有可构建内容；后续恢复相应源码时再核验。当前前端主源以 `frontend-clean/README.md` 为准。

分析范围覆盖仓库自有 HTML、CSS、JavaScript、Java、SQL、PowerShell、Maven 与服务配置，并包含测试、Node 实验后端、根 `src` 历史实现及 `temp_upload` 部署副本。相同内容按哈希归并，差异副本单独比较；图片、音频、exe、下载的 JCEF 运行库、第三方依赖、构建产物不属于自有源码。文末列出文件清单。

当前工作区存在既有未提交的前端、配置和测试变更，保留其内容。本次新增开放详设并同步相关 Markdown，不修改业务代码。下列平台目录表保留历史上下文，精简工作区现状以前述边界为准。

| 目录或入口 | 实际定位 | 构建与加载关系 |
| --- | --- | --- |
| 根 `pom.xml` | Maven 聚合工程 | 只聚合 `jcef-test`，不聚合 `server-java` 或根 `src` |
| `frontend-clean/index.html`、`css`、`js` | 当前前端主源 | HTML 以经典脚本按序加载，共享全局对象，没有前端打包器；Three.js r128 及后处理脚本位于 `js/vendor/three/` |
| `jcef-test` | 当前桌面主模块 | `com.bookemu.App` 启动 JCEF 和本地 Java 服务 |
| `server-java` | 独立 Spring Boot 服务 | 独立 Maven 构建；提供社交和一部分 AI/TTS API |
| 根 `src/main` | 历史 Java 实现 | 不在根 Maven 当前构建链路，和桌面模块有实质差异 |
| `server/server.js` | Node AI 实验入口 | `package.json` 的 start 指向此文件，挂载 `/api/chat` |
| `server/app.js` | 另一套 Node 社区实现 | 不由当前 start 启动，引用 ws/mysql2/bcryptjs/jsonwebtoken 等未在当前 package.json 声明的依赖 |
| `temp_upload` | 静态发布副本 | 由同步脚本复制，不能作为第二份开发主源 |
| `database/init.sql` | 历史 Node 社区数据库 | `book_realm` 的论坛、情绪、通知等模型 |
| `schema.sql` | 当前 Spring 社交数据库 | `bookemulator` 的用户、好友、动态、聊天模型 |

历史 `carousel.js`、`social.js`、`social_test_half.js` 和 `social.css` 未随 `frontend-clean` 交付；它们的能力不能直接视为当前页面的运行能力。

## 2 技术选型

以下版本取自仓库声明，不代表最新版或兼容性升级建议。

| 层次 | 当前技术 | 使用原因及约束 |
| --- | --- | --- |
| UI | HTML5、CSS3、原生 JavaScript | 复用现有组件与视觉，不为整理架构引入前端框架 |
| 图形 | Canvas 2D、SVG、Three.js 0.128.0 | Canvas 用于背景和探索人生，SVG 用于星轨，Three.js 用于星云与星座 |
| 图形后处理 | Three.js 示例中的 EffectComposer、Bloom、OrbitControls | 已随包提供 r128 固定版本（`frontend-clean/js/vendor/three/`）；字体仍通过 CDN 加载 |
| 桌面 | Java 17、Swing、`me.friwi:jcefmaven:146.0.10` | 包装现有 Web 视图；当前主要环境为 Windows x64 |
| 本地服务 | `ServerSocket`、每连接一个线程、手写 HTTP/JSON | 不同于 `com.sun.net.httpserver.HttpServer`；需控制协议解析、请求体与线程资源 |
| 在线服务 | Java 17、Spring Boot 3.4.5、Web、JPA、WebSocket、Gson | 已有好友与消息持久化能力；独立于桌面服务生命周期 |
| 数据库 | MySQL 8 | 仅在线社交依赖；本地故事不以数据库为启动前提 |
| AI | Qwen/DashScope 的兼容接口 | Java 服务组装世界观和上下文，前端不直接持有供应商密钥 |
| 语音 | DashScope TTS、可选克隆、浏览器 Audio | 克隆资源和服务不可用时独立降级；播放失败不得阻塞剧情 |
| 本地持久化 | localStorage JSON | 数据分散，容量和迁移需显式处理；目前没有云端游戏存档 |
| 测试现状 | Node assert/vm、浏览器 CDP 脚本 | 已有基础，不具备完整覆盖统计和统一自动化环境 |

目标测试层使用 Node 内置测试能力组织 JS 逻辑，Java 增加 JUnit 测试与覆盖统计，浏览器流程沿用可控 CDP 方式先实现隔离环境。相关依赖和门禁尚待 Roadmap M1 配置，不能将 Maven 命令正常退出当作有测试执行。

## 3 当前运行架构

```mermaid
flowchart TD
    App[桌面 App 与 Swing] --> Cef[JCEF 加载本地 index.html]
    App --> Local[Main 启动 ServerSocket 默认 8080]
    Cef --> UI[原生 Web 界面]
    Web[Web 静态站点] --> UI
    UI --> State[ArcEngine 与 gameState]
    State --> Store[localStorage]
    UI --> Render[Three.js Canvas SVG]
    UI -->|多数 AI 翻译 TTS 请求写死 localhost| Local
    Local --> AI[Qwen 与 DashScope]
    UI -->|探索人生 REST 与 WebSocket| Spring[独立 Spring 服务默认 8080]
    Spring --> DB[(MySQL)]
    Spring --> AI
```

桌面程序以 `file:` 打开前端。`App` 查找前端路径、检查配置、启动后台线程并探测健康接口，然后打开浏览器窗口；即使健康探测失败也继续启动窗口。JCEF 缓存位于用户目录 `.bookemu-jcef`，优先查找随工程提供的运行库。

探索人生通过 `BOOKEMU_SOCIAL_ORIGIN` 覆盖服务地址，本地运行默认连接代码指定的远程社交 origin，Web 运行默认同源，并由 HTTP 协议推导 WebSocket 协议。其他 AI、翻译、TTS 和系统客户端仍多处写死 `localhost:8080`。因此当前 Web 同源社交可用不代表全部 AI 能力也已正确走反向代理。

桌面与 Spring 都默认使用 8080；在同一机器同时运行会存在端口冲突。`application.yml` 仅声明端口，没有显式声明仅监听 loopback，部署文档中的监听范围不能代替运行配置。

## 4 前端模块与依赖

| 模块 | 当前职责 | 主要依赖与目标边界 |
| --- | --- | --- |
| `main.js` | 本地身份入口、页面路由、菜单、场景切换 | 负责进入/退出，不承担故事规则；登录密码当前不提交后端 |
| `nebula.js` | 宇宙粒子、星云交互、主场景 | 管理自身渲染、事件、计时器与释放 |
| `constellation.js` | 书籍星座、纹理、搜索、选书、探索进度 | 管理图形与书籍展示；目录元数据后续统一 |
| `game-data-fanren.js` | 凡人结构化内容 | 3 个 Arc、72 个 DecisionPoint，注册 ID 为 `xianxia.fanRenXiuXianZhuan` |
| `game-data-dune.js` | 沙丘线性内容 | 7 个片段，无 Arc 数组，注册 ID 为 `scifi.shaQiu` |
| `arc-engine.js` | 节点导航、玩家状态、道具、宠物、选择快照和保存 | 领域规则主入口；目前还包含 DOM 与 AI 过渡，应逐步分离 |
| `game.js` | 剧情编排、三种叙事路径、存档 UI、背包、战斗、人物、星轨 | 当前大模块；后续拆分控制器、持久化适配器、视图与规则 |
| `ai-service.js` | AI 请求、选项、叙述、过渡和模拟打字 | 统一 API 客户端后只负责业务请求与结果规范化 |
| `i18n-runtime.js` | 字典、术语、DOM 观察、批量翻译与缓存 | 只改展示文本，不能更改领域 ID 或分支 |
| `tts.js`、`bgm.js` | 语音请求、播放、重播和背景音乐偏好 | 与故事推进解耦，晚到响应必须失效 |
| `system-panel.js` | 状态、空间、积分、任务、成就、地图、系统问答与语音 | 消耗和奖励规则需调用领域能力，视图不独立持有权威副本 |
| `explore-life.js` | Canvas 场景、设备凭据、公开动态、好友、资料、私聊和本地记录 | 社交持久化以服务端为准；私密记录不进入公开接口 |
| 三份历史 JS | 轮播与旧社区原型 | 保留可追溯性，未经专门迁移不重新挂载 |

### 4.1 页面与视觉设计

主流程为登录入口 → 宇宙 → 书籍星座 → 书籍封面/槽位 → 游戏，另有探索人生。游戏使用叠层面板展示菜单、人物、背包、宠物、地图、战斗和星轨。主视觉沿用深色宇宙、分类主题色、粒子和玻璃面板。

2026年11月22日按参考视觉重调星云与星座场景：背景改为深墨绿蓝，云层压扁拉长并收敛辉光，星点色温转向玉青与暖金。改动限定在 `nebula.js` 与 `constellation.js` 的视觉参数，界面布局、路由与交互未变。

CSS 分为基础与游戏样式、系统面板样式、探索人生样式；历史社交样式不在当前页面加载链路。新增样式应按视图作用域组织，避免全局同名选择器改变其他面板。主题、字体、字号、音量和语言属于用户偏好，不能参与故事状态计算。

## 5 领域模型与状态设计

### 5.1 当前核心结构

| 对象 | 关键字段 | 含义 |
| --- | --- | --- |
| Book | bookId、intro、segments、arcs、glossary、nameGlossary | 支持线性与故事弧两种人工内容；通用 AI 为另一条编排路径 |
| Arc | arcId、title、startDpId、decisionPoints、keyItems、arcConclusion、nextArc | 篇章和世界观约束 |
| DecisionPoint | id、context、choices、originalChoice、originalResult、showResult、grantItem、lootOnKill | 决策输入、已知结果和结构化奖励 |
| Choice | label、next，运行时添加 isOriginal 等属性 | 当前部分路线分类和跳转依赖文本匹配，需改为稳定 choiceId 与元数据 |
| PlayerState | age、cultivation、hp/maxHp、mana/maxMana、spiritRoot、location、items、pets | 人物与资源状态 |
| ChoiceSnapshot | arcId、dpId、label、isOriginal、result、context、age、cultivation、location、items、recordedAt 等 | 行动发生时的历史，不是当前状态的实时投影 |

### 5.2 当前存储与不足

| 存储键或载体 | 内容 | 当前约束 |
| --- | --- | --- |
| `bookemu_saves_v2_{bookId}` | 槽位列表、节点、人物摘要、完成节点、成就 | choiceHistory 使用最近 5 次摘要；与引擎快照分开写入 |
| `arc_engine_{bookId}_{slotId}` | 引擎快照与路线历史 | 当前保存最近 20 条；载入时 `value || default` 会覆盖合法 0 值 |
| `bookemu_progress_{bookId}` | 旧进度 | 需兼容、迁移，不能作为新模型主源 |
| 系统前缀 | 按书籍/槽位存积分、成就、消息、空间物品等 | 与引擎独立写入，存在部分成功的不一致风险 |
| `bookEmu_exploration` | 书籍探索百分比 | 来自已完成节点，应是派生数据 |
| `bookemu_lang` 等 | 语言、字号、音频等偏好 | 不应混入剧情记录 |
| `bookemu_social_accounts` | 本地显示名 → 设备 username/accessKey/userId | 社交身份恢复，不是密码认证；不用于公开响应 |
| `bookemu_explore_life` | 个人展示、本地动态缓存、讨论和备忘录 | 当前未按所有本地身份完全隔离，社交凭据隔离不代表全部内容隔离 |

### 5.3 目标状态边界

目标由一个 GameSession 聚合持有 `bookId`、`slotId`、`contentVersion`、当前位置、玩家状态、完整历史和辅助资源。UI 仅读取快照并提交命令。AI 生成内容只能作为待验证输入，不得直接写入人物属性或导航到任意 ID。

SaveRepository 封装 localStorage，提供读取、版本校验、旧格式迁移、提交、删除和容量错误。目标存档使用显式 `schemaVersion`；从 v2/引擎键迁移时先保留原数据，再生成新记录，成功后切换读取版本。多键写入不能宣称有数据库事务，应采用单个规范快照并结合临时记录、提交标识与恢复策略；每种中断位置均需测试。

新历史保留本轮全部提交记录；历史记录中的物品等集合必须深拷贝。旧记录缺失字段使用未知值，不推造历史；原来已截断的内容无法恢复。成就、积分、探索率为确定规则与派生结果，重新渲染、刷新或重连不得重新发奖。

### 5.4 《小王子》开放世界目标

本节为待实现的设计，详见 [开放详设](docs/little-prince/OPEN_WORLD_DESIGN.md)第 17–18 节。已有 B612 模型加载、携带与日落镜头不代表开放物理完成。本次只修订 Markdown。

继续沿用 Three.js 网页，渐进拆分输入移动、物件注册、物理支撑、环境、动作执行、关系故事、存档与 UI。模型节点绑定与稳定游戏对象 ID 分离，交互件和变化实例能够独立保存。动作先校验，再执行，完成后提交带唯一 ID 的事实事件。人物记忆消费事件，环境持续根据实际空间重新计算。

球面重力和朝向使用球心法线，接地检测实际物件支撑。搬运抓握、推拉和摆放同步碰撞，避免手持物与角色自碰撞弹飞。物理采用固定时间步、子步和休眠，具体库与实现留待原型验证，无需先迁移游戏引擎。

太阳时钟、当地地平线、风场遮挡、容量水量与局部热源统一计算。坐下只改变人物和镜头，不重启太阳动画。旧固定日落镜头在替换期间标作原型，不能作为 OW-09 自由追日落的完成依据。

存档保存相对星球变换、物件内容物与约束、世界相位、地表编辑增量、玫瑰情境意愿及语义经历。临时特效可重建，重要物件变化与记忆保留。旧档备份迁移，单对象损坏隔离恢复。场景生命周期隔离加载和 AI 回调，环境单组件异常不能阻断基本移动、保存提示和退出。

AI 读取当前事实与筛选经历，仅提供对白、笔记与提示。任何提议动作经已有能力与规则校验，断网有本地话题。详设 OW-01–26 作为未来行为验收，本节不承诺未经执行的帧率、兼容库或测试通过数。

## 6 服务职责与接口差异

### 6.1 当前提供者

| 能力 | 桌面 Java | Spring 服务 | Node AI 入口 |
| --- | --- | --- | --- |
| 会话、系统、NPC、基础旁白 | `/api/chat/init`、`choice`、`narrative`、`npc`、`system` | init、system、npc、narrative | init、system、npc、narrative |
| 选项生成与改命叙述 | 未提供 `/api/chat/generate-choices` 和 `/api/chat/narrate` | 提供 generate-choices、narrate | 提供 generate-choices、narrate |
| 篇章过渡专用路由 | 未提供 | 未提供 | 未提供 |
| 故事扩展 | `/api/story/generate`、`continue`、`universal` | 未提供对应路由 | 未提供对应路由 |
| 动态翻译 | `/api/i18n/translate` | 未提供 | 未提供 |
| 语音与系统辅助 | `/api/tts`、`/api/system/intro`、`help`、`item` | tts、help、item | 未提供 |
| 在线社交 | 未提供 | `/api/social/**`、`/ws/explore` | 当前 AI 入口未提供 |

`ai-service.js` 的基础地址已经包含 `/api/chat`，业务方法又传入 `/chat/init`、`/chat/generate-choices` 等，组合为 `/api/chat/chat/...`。其他游戏代码直接请求 `/api/chat/init`，因此部分路径成功不能证明 AI 适配层成功。

`_streamPost` 实际先 `response.text()` 读取全部结果，再由 `_simulateStream` 模拟输出，不是 SSE 或增量模型流。真流式不作为核心阶段前置条件，若新增应独立设计取消、分块协议与错误恢复。

本地 `GameManager` 以 ConcurrentHashMap 保存服务端临时会话，`processChoice` 只做有限处理，路由传入固定选择参数。它不是前端 ArcEngine 的完整服务端镜像，也没有持久化游戏进度。

### 6.2 目标接口边界

M2 定义统一 ApiClient：基础地址只包含 origin 与 `/api`，方法使用相对资源路径，禁止重复追加前缀。通过明确配置分别指定故事、社交和语音提供者，不能根据页面端口猜后端能力。

| 领域 | 目标请求 | 目标响应与规则 |
| --- | --- | --- |
| AI 选项 | bookId、arcId、dpId、locale、originalChoice、近期历史、人物快照 | choices 含 choiceId、label、isOriginal、已验证的 next；未知节点拒绝 |
| AI 叙述 | 有效选项 ID、场景和快照 | narrative、来源标识、可恢复错误；不得空结果仍发放奖励 |
| 翻译 | texts 数组、目标 locale | 同长度同顺序 translations；可保留旧兼容字段适配器，不让双重 JSON 字符串格式继续传播 |
| TTS | text、locale、voice 配置 | 音频、格式和实际使用的克隆状态；播放与剧情提交分离 |
| 辅助问答 | bookId、question、人物上下文 | answer；不改变权威人物状态 |

目标错误格式统一包含 `code`、用户可读 `message`、`retryable`；客户端内部可附 requestId 用于关联。旧路由通过适配器渐进迁移。桌面故事服务需要补齐选项、叙述和过渡能力；在线故事模式选择明确提供者并验证能力矩阵，不默认 Spring 已支持全部故事 API。

## 7 社交数据与协议

Spring Controller 通过 Repository 操作 User、Friendship、ExplorePost 和 ChatMessage。当前没有独立的社交领域 Service 层，好友和消息规则在 Controller 中。后续以服务层承载身份、关系、去重和事务边界，Controller 负责输入输出。

| 数据实体 | 关键内容 | 规则 |
| --- | --- | --- |
| User | username、nickname、avatar、cultivation、accessKey、lastActiveTime | accessKey 是设备身份凭据，响应需用 DTO 排除；online 是临时状态 |
| Friendship | userId、friendId、status、createdAt | PENDING → ACCEPTED/REJECTED；拒绝后允许再次申请；双方关系查询要避免重复 |
| ExplorePost | 作者、内容、imageData、bookTitle、likesCount | 公共分享持久化；前端点赞/评论不等于服务端已实现 |
| ChatMessage | senderId、receiverId、content、isRead、createdAt | 必须已成为好友；任何参与者删除当前为双方全局删除 |

REST 使用 `X-Social-Key` 校验身份；WebSocket 建立后发送 `REGISTER_USER`，携带 userId 和 accessKey 进行绑定。服务器维护用户到多个连接的集合。服务端事件包括 `NEW_POST`、`PRIVATE_CHAT`、`CHAT_MESSAGE_DELETED`、`NEW_FRIEND_REQUEST`、`FRIEND_REQUEST_ACCEPTED`、`FRIEND_REQUEST_REJECTED`。

聊天以数据库写入成功为提交点，再通过 WebSocket 投递，HTTP 与 WS 的重复消息按消息 ID 合并。连接断开时历史仍保留，重连后通过 REST 校对。当前不保证离线消息主动推送、多节点路由或严格的投递一次语义。

目标将公开资料改为显式 DTO，禁止直接序列化带 accessKey 的 User。写操作检查身份和资源归属；头像按格式、长度和签名校验。私密备忘录与公开动态使用不同的数据通道，不通过广播发送私密记录。

## 8 目标部署与配置

```mermaid
flowchart LR
    Desktop[JCEF 本地页面] --> Client[统一客户端配置]
    Web[Web 页面] --> Client
    Client -->|本地故事 origin 或已配置在线提供者| Story[故事 翻译 语音适配器]
    Client -->|社交 origin| Proxy[Nginx HTTPS 与 WSS]
    Proxy --> Social[Spring 社交服务]
    Story --> Provider[模型与语音供应商]
    Social --> Mysql[(MySQL)]
    Client --> Save[本地 SaveRepository]
```

目标桌面本地服务使用独立可配置端口，例如 18080，并只绑定 loopback；Spring 保持独立端口，公网入口通过 HTTPS/WSS 反向代理。18080 是拟定配置，当前代码仍默认 8080。客户端地址必须来自单一配置入口，协议与跨域策略随部署环境明确设置。

模型与数据库凭据通过环境变量注入；桌面已支持 `QWEN_API_KEY`、`DASHSCOPE_API_KEY`，前端路径已支持 `BOOKEMU_FRONTEND` 和系统属性覆盖。密钥、SSH 口令和生产地址不应进入可分享文档或前端发布包；部署脚本的机器专用值应移至私有环境配置。

开发主源仅为根前端和明确选择的服务模块。先验证主源，再生成 `temp_upload`，按哈希验证发布清单。发布包只包含静态资源，不包含 Java 源码、配置秘密、测试和部署工具。`server/server.js` 当前对父目录提供静态访问，只可作为隔离开发原型，不能直接作为目标发布方案。

MySQL 的 `ddl-auto:update` 是当前开发行为；目标发布使用版本化迁移与备份恢复，禁止以历史 `database/init.sql` 覆盖当前社交数据库。数据库迁移、源目录删除、上线和端口改动均属于后续实施，本次没有执行。

## 9 测试架构与验证现状

| 层次 | 核心对象 | 隔离边界 |
| --- | --- | --- |
| 单元 | 导航、属性、快照、偏移率、积分、消息合并 | 固定时间与随机源；内存 Storage；无真实网络 |
| 契约 | API 路径、DTO、JSON、HTTP 错误、WS 事件 | 本地可控提供者；客户端和服务端同一组样例 |
| 集成 | Controller/Service/Repository、保存迁移 | 独立测试数据库与 localStorage，失败可回滚 |
| 端到端 | PRD E2E-01 至 E2E-09 | 自动启动隔离站点、浏览器和必要服务，禁连生产 |
| 桌面冒烟 | `App --check`、JCEF 启动、端口与资源 | 指定 Windows/JDK/JCEF 环境 |

2026年11月22日本地检查（`frontend-clean`）：`node --test tests/verify.cjs` 5 个用例全部通过，`node tests/arc-engine.test.js` 通过；当前 HTML 加载的 13 个本地 JS 语法检查通过。Three.js r128 与后处理脚本已改为本地 vendor 加载，星云与星座画布在 1440×900 下完成初始化并渲染。历史 `social_test_half.js` 未随精简目录交付。浏览器脚本和 Maven 构建未纳入统一门禁，不据此宣称 E2E 或 Java 测试通过。

现有 ArcEngine 测试覆盖分支、快照、持久化和槽位隔离；星轨脚本覆盖布局；社交脚本覆盖双用户申请、私聊、删除和头像，但默认访问远程服务。本地到云脚本还包含固定文件路径和服务地址。目标先改为环境化、可自启动、带清理步骤的隔离测试，再作为门禁。

## 10 架构决策与风险收敛

| 决策 | 后续执行方式 | 验收依据 |
| --- | --- | --- |
| 保留原生前端与双 Java 职责 | 本地故事、远程社交各司其职，以统一客户端适配 | FR-03、FR-05、FR-11–15 |
| 前端领域状态为本地故事权威 | UI、系统面板与存档读取同一聚合，服务端会话仅辅助 | FR-04、FR-06–08 |
| 保留多种内容模式 | 显式能力描述与编排适配，先不强制迁移全部线性数据 | FR-02–03、E2E-09 |
| 稳定 ID 代替文字判断 | choiceId、isOriginal、next 与显示文案分离 | FR-04、FR-09 |
| 请求统一且可取消 | 请求携带会话、书籍、槽位、语言版本，过期结果不提交 | NFR-02–03 |
| 历史实现先标记后收敛 | 测试覆盖替代入口后再决定归档，禁止同步维护多份逻辑 | M1、M7 |
| 离线按冷启动定义 | 固定依赖随包、预设内容可运行、无网络时明确降级 | FR-15、NFR-01 |

端口冲突、重复 API 前缀、路线误分类、0 值恢复、历史截断、公开实体携带凭据、测试默认连生产和副本漂移均是后续优先处理项。处理顺序与交付门槛见 Roadmap，本文不把规划当成已实现状态。

## 11 源码覆盖清单

下表由实际文件扫描生成，记录 2026年11月21日的工作区状态；当前交付前端以 `frontend-clean` 为准，根目录副本已不再维护。相同内容列出副本位置，差异实现分别列出；行数用于定位规模，不作为代码质量指标。

<!-- source-inventory -->

扫描覆盖 105 个源码、配置与测试文件，按内容归并后为 78 组。所有文本完整读取后提取模块、依赖、入口和接口；同内容副本在下表归并。依赖锁文件也纳入读取，二进制资源不计入代码。

| 文件或相同内容副本 | 行数 | SHA256 前 12 位 |
| --- | --- | --- |
| `auto-deploy.ps1` | 66 | `5e2872935b78` |
| `css/explore-life.css`<br>`temp_upload/css/explore-life.css` | 1350 | `6fbbce3d9666` |
| `css/social.css`<br>`temp_upload/css/social.css` | 2402 | `9a7b9c8a4f0b` |
| `css/style.css`<br>`temp_upload/css/style.css` | 3262 | `26e545648479` |
| `css/system-panel.css`<br>`temp_upload/css/system-panel.css` | 1471 | `24c7a1d3f4e7` |
| `database/init.sql` | 236 | `21a8f79db3ea` |
| `deploy.ps1` | 36 | `ac5f27b54f59` |
| `index.html`<br>`temp_upload/index.html` | 1237 | `c1dc7888261e` |
| `jcef-test/pom.xml` | 49 | `20908c0a3cf1` |
| `jcef-test/src/main/java/com/bookemu/App.java` | 170 | `660cc1c68cfc` |
| `jcef-test/src/main/java/com/bookemu/Main.java` | 83 | `023846b818a7` |
| `jcef-test/src/main/java/game/GameManager.java`<br>`src/main/java/game/GameManager.java` | 72 | `b2faf7f4ec6b` |
| `jcef-test/src/main/java/game/PlayerState.java`<br>`src/main/java/game/PlayerState.java` | 83 | `165f574cd0f9` |
| `jcef-test/src/main/java/game/SceneResult.java`<br>`src/main/java/game/SceneResult.java` | 49 | `505e82f8af4a` |
| `jcef-test/src/main/java/game/StoryData.java`<br>`src/main/java/game/StoryData.java` | 165 | `18be54eebcb9` |
| `jcef-test/src/main/java/model/ChatRequest.java`<br>`src/main/java/model/ChatRequest.java` | 31 | `a2c4154da7b1` |
| `jcef-test/src/main/java/server/ChatHandler.java` | 465 | `81055f268600` |
| `jcef-test/src/main/java/server/SimpleHttpServer.java`<br>`src/main/java/server/SimpleHttpServer.java` | 29 | `324ecea65888` |
| `jcef-test/src/main/java/service/AIService.java` | 204 | `d31ea772d327` |
| `jcef-test/src/main/java/service/SystemService.java` | 223 | `bd4f53f4141e` |
| `jcef-test/src/main/java/service/TtsService.java` | 376 | `4c0558740783` |
| `jcef-test/src/main/resources/config.properties` | 22 | `634304990a07` |
| `js/ai-service.js`<br>`temp_upload/js/ai-service.js` | 258 | `169578d60b7c` |
| `js/arc-engine.js`<br>`temp_upload/js/arc-engine.js` | 581 | `747eb9f072e2` |
| `js/bgm.js`<br>`temp_upload/js/bgm.js` | 68 | `5771fc486246` |
| `js/carousel.js`<br>`temp_upload/js/carousel.js` | 184 | `1c24f7d03303` |
| `js/constellation.js`<br>`temp_upload/js/constellation.js` | 2555 | `34fbad8ce7e8` |
| `js/explore-life.js`<br>`temp_upload/js/explore-life.js` | 2175 | `17db778c3bec` |
| `js/game-data-dune.js`<br>`temp_upload/js/game-data-dune.js` | 79 | `7979adf63b3d` |
| `js/game-data-fanren.js`<br>`temp_upload/js/game-data-fanren.js` | 1198 | `0a5f01f8c282` |
| `js/game.js`<br>`temp_upload/js/game.js` | 4834 | `710fd648e90d` |
| `js/i18n-runtime.js`<br>`temp_upload/js/i18n-runtime.js` | 279 | `623b7168f2c3` |
| `js/main.js`<br>`temp_upload/js/main.js` | 432 | `bfbda2969441` |
| `js/nebula.js`<br>`temp_upload/js/nebula.js` | 696 | `8f7c9ced06df` |
| `js/social_test_half.js`<br>`temp_upload/js/social_test_half.js` | 932 | `6797ab069689` |
| `js/social.js`<br>`temp_upload/js/social.js` | 2165 | `7cb05009bc28` |
| `js/system-panel.js`<br>`temp_upload/js/system-panel.js` | 1709 | `eafb1bbef70f` |
| `js/tts.js`<br>`temp_upload/js/tts.js` | 195 | `ec4b6c1048ee` |
| `pom.xml` | 15 | `cf842110c980` |
| `schema.sql` | 56 | `178a356496ac` |
| `server-java/pom.xml` | 66 | `641d66c292ec` |
| `server-java/src/main/java/com/bookemulator/BookEmulatorApplication.java` | 17 | `be983a60f4ab` |
| `server-java/src/main/java/com/bookemulator/config/ExploreWebSocketHandler.java` | 114 | `ea7dd6338e69` |
| `server-java/src/main/java/com/bookemulator/config/WebConfig.java` | 27 | `c72f8a5dcecb` |
| `server-java/src/main/java/com/bookemulator/config/WebSocketConfig.java` | 24 | `13914f9361d7` |
| `server-java/src/main/java/com/bookemulator/controller/ChatController.java` | 75 | `a5aef7ec11aa` |
| `server-java/src/main/java/com/bookemulator/controller/SocialController.java` | 506 | `5247d929c308` |
| `server-java/src/main/java/com/bookemulator/controller/SystemController.java` | 270 | `ed84a68d3d68` |
| `server-java/src/main/java/com/bookemulator/entity/ChatMessage.java` | 41 | `85fd90fe8c79` |
| `server-java/src/main/java/com/bookemulator/entity/ExplorePost.java` | 53 | `84e99cc491bf` |
| `server-java/src/main/java/com/bookemulator/entity/Friendship.java` | 38 | `73c970f3b0b4` |
| `server-java/src/main/java/com/bookemulator/entity/User.java` | 54 | `fb9374927fe6` |
| `server-java/src/main/java/com/bookemulator/model/ChatRequest.java` | 53 | `f82bfcd2578c` |
| `server-java/src/main/java/com/bookemulator/repository/ChatMessageRepository.java` | 18 | `73b37c73f7f5` |
| `server-java/src/main/java/com/bookemulator/repository/ExplorePostRepository.java` | 10 | `7119daaab8e3` |
| `server-java/src/main/java/com/bookemulator/repository/FriendshipRepository.java` | 18 | `01e7751ca26d` |
| `server-java/src/main/java/com/bookemulator/repository/UserRepository.java` | 14 | `061e3e8e28d2` |
| `server-java/src/main/java/com/bookemulator/service/AIService.java` | 447 | `3e6d0147906b` |
| `server-java/src/main/resources/application.yml` | 23 | `32ab82a05535` |
| `server/app.js` | 751 | `28942c8eeb48` |
| `server/data/books.json` | 122 | `9efe3cd4b37a` |
| `server/package-lock.json` | 1130 | `a62aae09a9d9` |
| `server/package.json` | 17 | `dd9611bfe5f9` |
| `server/routes/chat.js` | 400 | `3a90137d4c62` |
| `server/server.js` | 32 | `6b3d1add2cb9` |
| `src/main/java/com/bookemu/App.java` | 99 | `188cbd9340c6` |
| `src/main/java/com/bookemu/Main.java` | 80 | `d4121f13f203` |
| `src/main/java/com/bookemulator/config/ExploreWebSocketHandler.java` | 50 | `b10161b94e50` |
| `src/main/java/server/ChatHandler.java` | 461 | `2a79c7cf9f08` |
| `src/main/java/service/AIService.java` | 188 | `25189e7738a1` |
| `src/main/java/service/SystemService.java` | 214 | `9dfa01999968` |
| `src/main/java/service/TtsService.java` | 372 | `2c62f400ca88` |
| `src/main/resources/config.properties` | 20 | `3b2089026697` |
| `sync-to-temp.ps1` | 63 | `b61a427aa5a4` |
| `tests/arc-engine.test.js` | 77 | `04e8452cf481` |
| `tests/explore-friends-browser.test.js` | 122 | `d1ef86ab5f43` |
| `tests/explore-local-cloud.test.js` | 83 | `e0ebf2421483` |
| `tests/fate-trail-layout.test.js` | 160 | `ab68d47822a2` |
