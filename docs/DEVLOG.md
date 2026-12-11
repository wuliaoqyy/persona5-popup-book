# 开发日志 · Devlog

按时间顺序记录这个立体书从第一行代码到能稳定运行的排障过程。每条都是**真出现过**的问题，写清了现象、根因和修法。

> 环境：Windows + 本机 Chrome 130 / three.js r155 UMD / 无构建步骤。
> 验证手段：`playwright-core` 驱动本机 Chrome，`--enable-unsafe-swiftshader` 走软件渲染，截图 + 采样像素 + `page.evaluate` 读运行时状态。

---

## 0. 起手：为什么不用 `chrome --headless --screenshot`

最初想用 Chrome 自带的无头截图做自检，命令跑完不出文件、也没有报错。换成 `playwright-core` + 本机 Chrome 可执行文件后稳定：

```js
const { chromium } = require('playwright-core');
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']
});
```

**注意一个坑**：软件渲染下帧率只有 **3 fps 左右**。判断"动画没跑完"时不能按真实时间换算——曾经以为翻页动画卡死，实际是 18 帧要跑 6 秒。所以读状态时要么等够久，要么直接调 `P5.jumpTo(i)` 走无动画路径。

---

## 1. 首屏全黑：diorama 初始不可见

**现象**：页面能出书，但五个章节一件立体纸艺都没有。

**根因**：`build()` 之后只把 `group.visible` 设了 `false`，却没给折叠状态赋初值；而 `applyFold()` 里 `scale.y = 0.02 + 0.98 * local` 在 `k` 为 `undefined` 时得到 `NaN`，此后矩阵全 `NaN`，整组连子物体一起消失。

**修法**：构建后显式给首章 `k = 1 / target = 1 / from = 1 / t = dur`，其余章 `k = 0`，并且 `applyFold` 只在 `k > 0.005` 时才真正改矩阵。

---

## 2. `NaN` 折叠：所有机关永久隐形（本项目最大的坑）

**现象**：第 1 章一件东西都看不到，金色提示圈也一个都没有——用户因此"点哪儿都没反应"。

**根因**（比第 1 条更深一层）：

```js
// 构建时
api.k = 0; api.target = 0; api.t = 0; api.dur = 0.5;
// 紧接着首章被强行立起
dioramas[0].k = 1; dioramas[0].target = 1;
// 但 api.from 从来没赋值
```

`stepFold()` 里：

```js
d.k = d.from + (d.target - d.from) * e;   // undefined + ... = NaN
```

`NaN` 会顺着 `applyFold()` 一路传下去：

```js
g.visible = k > 0.005;   // NaN > 0.005 → false
if (!g.visible) return;  // 直接返回，且每帧都会重新算成 NaN
```

于是首章**每帧都被判定为不可见**。因为热点物体也在同一个组里，`objCenterPx()` 拿不到包围盒，`hintPoints()` 返回空数组——**连提示光圈都不会画**，用户看到的就是"什么都没有、点不动"。

**修法**（三层保险）：

```js
// 1) 构建时补齐初值
api.k = 0; api.target = 0; api.t = 1; api.dur = 1; api.from = 0;

// 2) 时间曲线前兜底
function stepFold(d, dt) {
  if (!isFinite(d.from)) d.from = isFinite(d.k) ? d.k : 0;
  if (!isFinite(d.k)) d.k = d.from;
  ...
  if (!isFinite(d.k)) d.k = 0;
}

// 3) 应用前兜底
function applyFold(g, k) {
  if (!isFinite(k)) k = 0;
  g.visible = k > 0.005;
```

**教训**：动画状态机里任何 `from` 都要有初值；`NaN` 在比较运算里永远为 `false`，不会抛异常、不会进控制台，是最难查的一类"静默失败"。

---

## 3. 桌面色不随章节变

**现象**：第 1 章桌面是绿的，切到第 5 章（夜）桌面还是绿的。

**根因**：场景里 `tableMesh` 的材质色是写死的，`api.table` 只是数据没被消费。

**修法**：每帧按当前章节插值，并把背景与雾一起带下去：

```js
const hex = api.table || '#27483f';
tableMat.color.lerp(new THREE.Color(hex), 1 - Math.pow(0.015, dt));
scene.background.lerp(new THREE.Color(hex).multiplyScalar(0.4), k);
scene.fog.color.copy(scene.background);
```

用 `1 - pow(0.015, dt)` 而不是固定系数，是为了让过渡速度与帧率无关。

---

## 4. 连点"下一章"只前进一页

**现象**：快速点三次箭头，只翻了一页。

**根因**：翻页动画期间 `goTo()` 直接 `return`，后来的请求被丢弃。

**修法**：引入"目标"与"泵"：`state.want` 记住最终目标，每次翻页结束调 `P.pump()` 继续推进，直到 `want === idx`。

```js
function goTo(target) { state.want = target; if (!turning && !anim) stepToward(); }
P.pump = function () { if (!state.turning && !state.anim && state.want != null) stepToward(); };
```

---

## 5. 拖桌面旋转，松手瞬间归零

**现象**：拖动书转了一点，一松手就弹回原角度。

**根因**：每帧都有"旋转衰减"逻辑，拖拽过程中也在衰减，手指还没松就已经被拉回。

**修法**：衰减条件加 `!state.drag`；另外旋转时按角度轻微缩小书体，避免旋转后超出取景框：

```js
if (!state.turning && !state.drag && state.rot) state.rot *= Math.pow(0.02, dt);
if (state.rot) {
  book.rotation.y = state.rot;
  book.scale.setScalar(1 - 0.14 * Math.min(1, Math.abs(state.rot) / (25 * DEG)));
}
```

---

## 6. "点上不动"（一）：隐藏的地图层吞掉所有点击

**现象**：整页任何位置都点不动，只有按钮可用。

**根因**：地图弹层 `.mapview` 是靠 `opacity: 0` 隐藏的，但内部是 SVG——**SVG 子元素的 `pointer-events` 默认是 `visiblePainted`，会覆盖父级的 `none`**。于是整块不可见的 SVG 铺在页面上，把所有指针事件吃掉了。

**修法**：

```css
.mapview, .mapview * { pointer-events: none }
.mapview.open, .mapview.open * { pointer-events: auto }
```

---

## 6.5. 同一个坑的第二层：`.ui button` 让"关闭 ×"常驻可点

**现象**：修完上一条后，右上角的「音效」「地图」胶囊仍然点不动（Playwright 报 `#mapClose ... intercepts pointer events`）。

**根因**：`.ui button{pointer-events:auto}` 的**优先级(0,1,1) 高于 `.mapview *`(0,1,0)**，所以即使地图关着，里面那个"关闭 ×"按钮依然是 `auto`，正好压在右上角。

**修法**：提高特异性并加 `!important`，把地图层的按钮也彻底关掉：

```css
.ui .mapview, .ui .mapview * { pointer-events: none !important }
.ui .mapview.open, .ui .mapview.open * { pointer-events: auto !important }
```

**教训**：用 `opacity: 0` 隐藏可交互层，比 `display: none` 危险得多；全域 `button { pointer-events: auto }` 这种写法会把隐藏层的按钮一起放出来。

---

## 7. "点上不动"（二）：单击书页不翻页

**现象**：只有按住拖动才翻页，点一下没反应——大多数人的第一反应就是"点一下"。

**修法**：`pointerup` 时若未位移且落在书页四边形内，按左右半页直接 `autoTurn(±1)`；并用 `bookQuad()`（书页四角投影）判断是否真的在书上，避免点空白桌面误翻页。

---

## 8. 人物卡片抢走翻页点击

**现象**：点人物所在的区域，翻页失效。

**根因**：拾取有"30px 容差"兜底，人物卡片常驻页面中央，很容易落进容差范围。

**修法**：容差阶段直接跳过 `name === 'puppet'` 的热点；人物必须被**精确命中**才响应，绝不抢翻页。

```js
hs.forEach(function (h) {
  if (h.name === 'puppet') return;   // 人物不参与容差
  ...
});
```

---

## 9. 提示光圈位置和机关对不上

**现象**：3D 里画的光环总是偏，且不同章节偏得不一样。

**根因**：环是 3D 物体，受透视、遮挡、折叠缩放影响；机关本身在动，环跟不上。

**修法**：改成 **DOM 层的光圈**。`world.js` 只提供屏幕坐标（`objCenterPx()` 投影包围盒中心），`ui.js` 用绝对定位的 `div` 画，同名热点去重、40px 内合并：

```js
P.drawHints = function (pts) { /* 创建/移动/复用/删除 div */ };
```

顺带的收益：光圈能用 CSS 做脉冲动画，也不再参与 `Raycaster`。

---

## 10. `pushState` 在 `file://` 与预览沙盒里直接抛异常

**现象**：双击 `index.html`（或在内置预览面板里打开）只看到一屏 `ERROR`，页面完全空白。

**根因**：`history.pushState(null, '', '#gate')` 在 **origin 为 `null`** 的文档里（`file://`、`about:srcdoc`）会抛 `SecurityError`。异常发生在章节切换的回调里，直接把首帧渲染后的整个流程打断。

**修法**：三级降级，失败就静默放弃路由，但**绝不打断翻页**：

```js
function setHash(key) {
  if (location.hash === key) return;
  try { history.pushState(null, '', key); }
  catch (e1) {
    try { history.replaceState(null, '', key); }
    catch (e2) { /* 无历史可写：路由失效，交互照常 */ }
  }
}
```

---

## 11. 铜铃前面听不见开门声

**现象**：18 个音效里 `door` 的电平只有 `0.01`（其他在 0.03~0.19）。

**根因**：WebAudio 的 `bandpass` 滤波器**峰值增益是 1（0 dB）**，不是 `Q`。锯齿波 150Hz 的谐波落在通带里只剩 1/5 幅度，再乘 `0.05` 的包络就听不见了。

**修法**：把包络峰值提到 `0.30`，Q 从 6 降到 3，并让中心频率从 520Hz 扫到 880Hz（门轴"吱呀"的关键就是频率漂移），另外补一层噪声与低频撞击。

**验证方式**：`AnalyserNode` 读时域峰值，逐个音效采样 14 次取最大：

```js
A.level(); // → 0.03 ~ 0.19，BGM 0.146，无削波
```

---

## 12. 美术层面的两处"穿帮"

| 现象 | 根因 | 修法 |
| --- | --- | --- |
| 第 1 章五座山飞出书页右边界（包围盒 x 到 5.25，书页到 3） | 山体半径 0.95~1.25、中心间距 1.5，第 5 座直接落在 x=4.1 | 半径改 0.52~0.64，位置 `-2.2 + i*1.06` |
| 第 5 章海面像悬空托盘 | 海面是 6.4×2.4、厚 0.02 的盒子，比书页宽且抬高了 0.02 | 改成 5.96×2.4、厚 0.012、贴到 y=0.008 |

**判断依据**：写了个脚本遍历场景所有 `Mesh`，输出包围盒，直接对比 `|x| ≤ 3`（书页半宽）——比肉眼找穿帮可靠。

---

## 13. 回归清单

每次改完都跑这几项（脚本化，避免"看着像没问题"）：

1. `node --check` 全部脚本。
2. 打开页面，收集 `pageerror` 与 `console.error`，必须为空。
3. `#btnSfx` / `#btnBgm` / `#btnMap` 逐个真实点击（验证没有被隐形层拦截）。
4. 点金色光圈坐标 → 检查 `createOscillator` 调用数增加（音效真的触发了）。
5. `P5.jumpTo(0..4)` 每章截图，确认立体件都立起来。
6. 390×844 竖屏截图，确认四个胶囊一行、标题不遮挡。

---

## 时间线

| 阶段 | 结果 |
| --- | --- |
| 概念与需求 | 英文 spec → 五章结构、配色、构图参数定稿 |
| 美术 | Canvas 程序化画角色卡片与跨页地图；three.js 里全用低多边形几何 |
| 主体 | 书体、翻页弯曲、折叠曲线、相机自适应 |
| 交互 | 拖动翻页、点击翻页、机关、地图、滑杆、键盘、hash 路由 |
| 排障 | 13 条记录里的 1~9（可见性、点击、拾取、定位） |
| 音效 | 18 种合成音效 + 原创爵士循环，UI 拆成两个开关 |
| 归档 | README / PROMPT / DEVLOG / 截图 / LICENSE |
