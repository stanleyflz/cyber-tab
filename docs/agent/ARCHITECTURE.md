# CyberTab 架构决策记录（ADR）

本文档记录 CyberTab 的核心架构与设计决策，作为后续新增组件与平台演进的统一依据。

---

## ADR-001：平台 + 零侵入自动发现插件架构（Widget SDK v1）
- **背景**：新标签页需要持续接入形态差异极大的组件（时钟、搜索、资讯、独立图标、图标集合等），避免每加一个组件就修改平台布局或注册清单。
- **决策**：
  - 平台能力集中在 `src/core/`、`src/components/`、`src/types/`。
  - 所有业务组件自包含于 `src/widgets/<kebab-id>/index.ts`，通过 Vite `import.meta.glob('./*/index.ts', { eager: true })` 自动发现并校验。
  - 组件经 `defineWidget(...)` 声明元数据、`defaultSize`、`mobileSize`、`surface`（`card` / `frameless`）、`editChrome`（`header` / `minimal`）、`resizable` 及 Zod `configSchema`。
  - 内部支持通过 `meta: { zh, en }` 自带双语文案，无需改动平台字典。
- **收益**：新增组件零侵入，未注册的第三方/未来组件在导入导出时也能安全保留原始配置。

---

## ADR-002：自由摆放网格与 `78px` 紧凑正方形 `1×1` 单元几何（含动态断点对齐）
- **背景**：
  - 用户希望图标能像桌面一样自由定位，不被强制顶格吸附。
  - 固定过宽的桌面容器（如 `1360px`）配合固定 RGL 断点（`lg: 1200`）存在两个问题：
    1. 12 列时单元格宽度偏宽（约 `90px+`），视觉上明显大于内部正方形图标。
    2. 在 `<= 1308px` 或把 `<main>` 收紧到 `1220px` 时，`WidthProvider(Responsive)` 测量的是扣除内边距后的内容宽度（`1112px < 1200px`），会退化命中 `md`（10 列，单格宽达 `96.8px`），进一步加剧 `1×1` 单元显得过宽。
- **决策**：
  - `ResponsiveGridLayout` 采用 `compactType={null}` 支持任意 `(x, y)` 自由摆放。
  - 导出 `DESKTOP_TARGET_COL_WIDTH = 78` 与 `computeDesktopCanvasMaxWidth(gridCols, gap, horizontalPadding)`，将桌面端 `<main>` 上限精确约束在目标列宽（12 列、16px 间距、108px 边距时为 `1220px`）。
  - 导出 `computeGridBreakpoints(gridCols, gap)` 动态计算严格单调的 RGL 断点（12 列、16px 间距时 `{ lg: 1080, md: 820, sm: 616, xs: 0 }`），保证桌面端内容宽度（`1112px`）稳定命中 `lg`（12 列 × `78px`），移动端（`< 640px`）稳定命中 `xs`（4 列 100% 流式宽度）。
  - 默认行高为 `88px`，与 `1×1` 图标+标题视觉高度匹配；`ShortcutWidget` 与 `IconFolderWidget` 采用 `aspect-square` + `gap-0.5` 自适应贴合单元框。
- **收益**：桌面 `1×1` 图标框与图标本体比例紧凑一致，彻底消除断点误降级造成的过宽占位框。

---

## ADR-003：所见即所得（WYSIWYG）无遮挡编辑模式与叠放合并
- **背景**：顶部浮动编辑横幅（`编辑模式 3 ✓`）位于文档流内，进入/退出编辑模式时会把整个画布向下顶或向上跳，破坏所见即所得体验；底部浮窗也占用画面视野。
- **决策**：
  - 移除底部悬浮工具栏，全局动作收拢至右键菜单（`CanvasContextMenu`）与双栏设置抽屉。
  - 移除顶部编辑模式横幅，进入/退出编辑模式保持**零垂直位移**。
  - 进入方式：右键菜单“编辑画布”、长按图标或组件 `520ms`（自动抑制松手后的误点击）。
  - 退出方式：点击空白处（移动距离 `< 5px` 且未打开弹窗/菜单）或按 `Escape` 键。
  - 编辑态下无框组件使用 `editChrome: 'minimal'`（轻微抖动 + 右上角 `×` + 点击直接打开设置），且支持拖拽图标叠放自动合并进 `icon-folder`（拖拽期间启用 `preventCollision` 防止被提前顶开）。
  - 合并的逆操作为 store 动作 `releaseFolder(folderId)`：集合内每个条目还原为独立 `1×1` `shortcut`（继承集合的形状/透明度/新标签页设置），各断点优先占用原集合锚点格，其余按行优先扫描空闲格位放置，保证零重叠（CT-013）。
  - `icon-folder` 在非 `1×1` 尺寸下以 `w×h` 网格「展开」直接平铺可点击图标，标题置于面板下方，与桌面 `1×1` 图标视觉对齐。
- **收益**：画面纯净，编辑前后的组件绝对位置完全一致。

---

## ADR-004：平台级移动端适配（4 列 `xs` 网格）
- **背景**：确保扩展页面在手机浏览器及窄屏视口下同样可用且不溢出。
- **决策**：
  - 使用 `src/lib/viewport.ts` 统一向组件注入 `viewport`、`isMobile`、`isTouch`，避免各组件重复监听 `matchMedia`。
  - 全站高度使用 `100dvh`，并配合 `viewport-fit=cover` 与 `.pb-safe` / `.pt-safe` 适配刘海与底部手势条。
  - Schema v3+ 原生存储独立的 4 列 `xs` 布局，迁移时自动按 4 列重排。
  - 移动端支持水平滑动切换桌面，侧边导航栏转为底部 Dock 并集成 `...` 操作菜单。

---

## ADR-005：本地优先 MV3 存储、Zod 校验与无损迁移
- **背景**：扩展运行在 Manifest V3 环境，需兼顾配置安全、离线可用及大文件壁纸缓存。
- **决策**：
  - 全站严格使用 `async/await`，禁止 `.then()` 链、`eval`、`new Function` 与内联脚本。
  - 轻量状态通过 Zustand + Immer + `persist` 写入 `chrome.storage.local`（回退 `localStorage`），大尺寸本地壁纸与每日一图缓存通过 `idb-keyval` 写入 IndexedDB。
  - 每次修改持久化字段均递增 `CURRENT_SCHEMA_VERSION`（当前 `7`），`persist` 自定义 `merge` 调用 `migratePersistedState()` 完成平滑迁移与孤儿布局修复；Immer reducer 内禁止 `structuredClone()` 代理对象。
  - JSON/YAML 导入导出及组件配置全链路通过 Zod 校验；中英文字典键路径对齐由 Vitest 强约束。

---

## ADR-006：平台共享图标渲染层与三栏组件库工作台（v0.1.2）
- **背景**：`shortcut`、`icon-folder`、`icon-grid` 与组件库均复用同一套图标解析与渲染逻辑，且用户需要在一个入口内完成内置组件添加、高频网站连续添加与自定义文字/纯色图标制作。
- **决策**：
  - 将 `SiteLogo`（含 256 条目 O(1) LRU 缓存与 `computeSiteLogoShadow`）与 `logoResolver` 抽离至平台共享层（`src/components/shared/SiteLogo.tsx`、`src/lib/logoResolver.ts`），移除旧组件目录的冗余转发层。
  - 重构 `WidgetLibraryModal` 为三分类工作台（内置组件 / 快捷地址 `QUICK_SITES_CATALOG` / 自定义图标 `CustomIconPane`），支持顶部选择目标桌面与行优先空闲格位放置。
  - 接入 `weather`（Open-Meteo 免密钥公共接口）与 `calendar` 两个零侵入内置插件。

---

## ADR-007：首帧零闪烁同步热启动、持久化图标缓存与多桌面保活预热（CT-035）
- **背景**：
  - `chrome.storage.local` 为异步接口，新开标签页首帧若先渲染硬编码默认桌面并在水合后整体替换，或首帧 `canvasWidth = 0` 空挂载一次，会造成进页闪屏。
  - `SiteLogo` 若仅在内存中缓存解析成功的图标地址，每次新开标签页都会重新按候选顺序请求可能 404 的 `/favicon.ico`，并在等待期间先渲染高对比彩底首字再跳变为白底图标。
  - 多桌面 DOM 保活后，若子组件（`WidgetWrapper`、`GroupContainer`）仍直接订阅全局当前激活桌面的 `state.widgets/groups/layouts`，切屏会导致后台隐藏桌面的分组子组件被清空卸载、展开态 `icon-folder` 退化回 `1×1`。
- **决策**：
  - **状态同步热启动镜像**：`adaptiveStateStorage` 在读写 `chrome.storage.local` 时同步镜像至 `localStorage`；Store 初始化阶段通过 `resolveInitialBootDesktopState()` 同步还原真实桌面，且当异步 `chrome.storage.local` 内容与热启动快照一致时跳过对象重建；`GridCanvas` 通过 `estimateInitialCanvasWidth()` 在首帧同步估算有效画布宽度。
  - **持久化有界 LRU 图标缓存**：`SiteLogo` 将已验证的图标 URL、可选压缩内联 `DataURL`（单条 `<= 16KB`、总量有界）与失败候选 TTL 持久化至 `localStorage`（`cybertab:logo-cache-v2`，严格限制 `<= 256` 条 LRU），新开标签页首帧同步命中直出，禁用缓存命中项的首帧底色/透明度过渡。
  - **面板级状态隔离与空闲预热**：每个 `DesktopGridPanel` 直接消费自身 `desk.widgets/groups/layouts`（切屏时保持引用恒等）并向下传递给 `memo` 化的 `WidgetWrapper` 与 `GroupContainer`（`Collapsible.Content forceMount` 保活）；首屏稳定后通过 `warmDesktopLogos` 与 `requestIdleCallback` 分片静默预挂载其余桌面组合，使首次切屏同样零等待、零闪烁。

---

## ADR-008：传统日历离线计算、单位置天气与多源热搜适配（CT-037 / Schema v7）
- **背景**：时钟需要扩展视觉形态并修复跨时区日进度；天气需要在不引入多城市状态的前提下保存当前位置或手动城市；日历需要展示农历、传统节日、节气、法定节假日与调休；资讯需要增加中文热搜源，同时保持插件隔离和外部数据安全。
- **决策**：
  - 时钟将时区快照、日序数、刷新延迟与表针角度抽为纯函数；使用目标时区的 UTC 日期键计算日进度，按下一秒/分钟边界递归调度，新增模拟表盘和醒目数字主题而不改变既有四种主题。
  - 天气只持久化一组 `cityName/latitude/longitude` 与 `locationMode: auto | manual`。旧配置默认 `manual`，不主动申请定位；仅在用户点击定位时请求 MV3 optional `geolocation`，定位先写设置草稿，保存后才持久化，失败不清空最后有效位置。Open-Meteo 天气与城市检索响应均经 Zod 校验，切换位置不保留上一城市数据。设置弹窗仅在当前组件的 Zod 配置草稿就绪后挂载 `ConfigPanel`，避免首帧空草稿传入必填数值字段。
  - 日历使用 `chinese-days` 本地计算农历、传统节日、节气与内置年度节假日/调休数据，使用 `lunar-javascript` 仅生成传统 `宜/忌` 参考。法定休息、普通周末、调休上班分别建模；年度数据缺失时明确 `available: false`，不从周末推断法定节假日；年度覆盖探测只缓存单年结果，不建立无界缓存。
  - 资讯保留单源展示与源切换持久化，由 `sources.ts` 统一注册七源，`fetchers.ts`/`apiSchemas.ts` 隔离各响应格式。百度、微博、知乎固定使用 `https://api-hot.imsyy.top` 的 DailyHotApi 公共实例，最佳-effort，不提供自建后端或动态权限配置；所有条目的 URL 在渲染前经过 `isSafeHttpUrl` 过滤。
  - Schema 升至 v7；沿用 SDK 的逐字段配置修复，新增枚举损坏只回退对应字段，未注册组件原始配置仍无损迁移。
- **边界**：所有功能仍封装在各自 `src/widgets/<id>/`，不修改 Widget SDK、不引入跨组件全局状态；外部接口失败只影响对应组件。传统黄历是算法生成的民俗参考，不作为决策建议。
