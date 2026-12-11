# 怪盗立体书 · Persona 5 Pop-Up Book

> 一本能用手翻的 3D 立体书。桌面上一本摊开的旧书，纸页跟着手指弯起来翻过去，低多边形的纸艺场景随之折平、再弹起。
>
> An interactive 3D pop-up storybook built with three.js — turn the paper pages by hand, and low-poly paper dioramas fold flat and spring back up.

![第一章：秀尽学园·校门](docs/screenshots/01-gate.jpg)

纯前端单页，无构建步骤、无网络依赖：`git clone` 之后双击就能跑。

---

## 快速开始

| 方式 | 操作 | 说明 |
| --- | --- | --- |
| **① 本地服务（推荐）** | 双击 `start.bat` | 起一个 `python -m http.server 8123` 并自动打开浏览器；关掉黑窗口即停止 |
| **② 直接打开** | 双击 `index.html` | `file://` 下也能完整运行（翻页 hash 历史会被静默降级） |
| **③ 任意静态服务器** | `npx http-server .` / `python -m http.server` | 端口随意，纯静态 |

> 浏览器要求：Chrome / Edge / Safari 近两年的版本（需要 WebGL2 与 WebAudio）。
> 字体用了 `Iowan Old Style → Palatino → Georgia → 宋体` 的衬线回退链，任何系统都有得用。

## 操作

| 动作 | 效果 |
| --- | --- |
| 按住书页左右拖 | 跟手翻页，过半松手自动翻完，不过半回弹 |
| 点书页左 / 右半边 | 直接翻一页 |
| 点**金色圆环** | 触发该页机关（铃、门、桥板、屋顶、风车、拉杆） |
| 按住风车叶片拖 | 无级调节转速，松手后带惯性衰减 |
| 在桌面上拖 | 整本书绕 Y 轴最大 ±25° 旋转，松手缓回 |
| `←` `→` / 底部箭头 / 五点滑杆 | 上一章 / 下一章 / 连续刮擦定位 |
| `Read this page` | 滑出阅读卡（标题、故事、怪盗笔记、机关按钮） |
| `Map` | 打开岛屿地图，点编号图钉飞过去 |
| `Esc` | 关闭阅读卡 / 地图 |
| `?ch=0…4` | URL 参数直接跳章（便于截图与调试） |
| `#gate` `#bridge` `#library` `#mill` `#lighthouse` | 章节路由，浏览器后退可用 |

右上角两个开关：**音效**（交互音）、**音乐**（原创爵士循环）。默认都关闭——浏览器不允许无手势自动播放。

## 五章

| # | 章节 | 场景 | 机关 |
| --- | --- | --- | --- |
| 01 | 秀尽学园·校门 | 草坡、纸山、松林、校门（Joker + Crow + Mona） | 敲铜铃 → 铃摆、双门开 |
| 02 | 天桥·河 | 木塔、绳桥、缺口、彩旗（Joker + Skull） | 点桥 → 缺的三块板滑回来 |
| 03 | 美术馆·书之屋 | 以一本摊开的书作屋顶（Joker + Fox） | 点屋顶 → 书页翻动 |
| 04 | 时钟塔·齿轮 | 石塔、红色锥顶、格构风车（Joker + Queen） | 拖叶片 → 转动、惯性衰减 |
| 05 | 东京塔·夜 | 夜色桌面、月亮、海、礁石、红灯塔、帆船（Joker + Panther） | 拉红色拉杆 → 灯闪两次，船回应两次 |

<p align="center">
  <img src="docs/screenshots/02-bridge.jpg" width="49%" alt="第二章：天桥·河">
  <img src="docs/screenshots/03-library.jpg" width="49%" alt="第三章：美术馆·书之屋">
</p>
<p align="center">
  <img src="docs/screenshots/04-mill.jpg" width="49%" alt="第四章：时钟塔·齿轮">
  <img src="docs/screenshots/05-lighthouse.jpg" width="49%" alt="第五章：东京塔·夜">
</p>

<p align="center">
  <img src="docs/screenshots/06-mobile.jpg" width="30%" alt="手机竖屏">
</p>

## 技术实现

单页应用，**零框架、零打包**：所有脚本都是经典 `<script>`，共享一个 `window.P5` 命名空间；three.js r155 的 UMD 单文件放在 `vendor/` 里，离线可用。

| 文件 | 职责 |
| --- | --- |
| `index.html` | 全部 CSS + UI 结构（三层：canvas / 暗角 / DOM 面板） |
| `js/art.js` | Canvas 2D 程序化绘画：角色卡片、整幅跨页地图贴图（1536×1077）、纸张噪点 |
| `js/puppet.js` | 把卡片贴图按部件装配成"纸偶"：头、身、脚、尾、手持物，带 bob/tilt 骨骼动画与接触阴影 |
| `js/chapters.js` | 五章场景与机关：几何工具（`piece/box/cone/cyl/pine/grass/flower`）、每章返回 `{group, pal, table, hotspots, action, update}` |
| `js/world.js` | 核心：相机适配、书体、翻页弯曲、折叠曲线、拾取、输入、帧循环 |
| `js/ui.js` | 面板、阅读卡、地图 SVG、金色光圈 DOM、hash 路由、音效触发点 |
| `js/sfx.js` | WebAudio 程序化音效（18 种）+ 原创爵士循环 |
| `js/main.js` | 启动与 rAF 循环 |

### 四个关键点

**1. 一张贴图管两页**
每章的跨页地图用 Canvas 画成 **1536×1077 的单张图**，左右两页共用同一个 `Texture`，靠 UV 分半来各取一半（左页 `u*0.5`，右页 `0.5+u*0.5`）。翻页时的"背面印刷"就是镜像 UV 的第二个网格，不需要第二张图。

**2. 翻页是 56 段网格的弯曲，不是旋转**
`PlaneGeometry(PW, PH, 56, 2)` 沿书脊平移后，绕 Z 轴转到 `θ`，再按 `x²·sin θ` 逐顶点抬 Z——页面就绕着一条移动的折痕卷起来。半页处换贴图（`p ≥ 0.5`），松手过半则补完 0.9s 动画，否则回弹。

**3. 折叠是"每片纸各自站起"**
每个立体件登记在 `group.userData.pieces`，`applyFold(k)` 按 `k` 给每片 `scale.y` 与 `rotation.x`：`k=0` 平摊隐藏、`k=1` 立起。时间曲线用 `easeOutBack` 做过冲，`(i % 12) * 0.035` 的相位差让后排比前排晚一点，就是纸艺"弹起"的手感。

**4. 命中判定用"射线 + 屏幕空间容差"**
真正的 `Raycaster` 只打热点对象；打不中时，退化为"对象包围盒中心距指针 < 30px"（和金色光圈同尺寸）。人物卡片被显式排除在外，避免抢走翻页点击。提示光圈不是 3D 环，而是 DOM 层按投影坐标定位的 `div`——省一次绘制，还能用 CSS 做脉冲。

## 音效

全部 **WebAudio 实时合成，仓库里没有任何音频文件**：翻页是带通噪声扫频，铜铃是四个非谐分音，门轴是锯齿波 + Q6 带通，灯塔是上行正弦簇，盖章式重击是低频下滑 + 噪声爆点。混响用程序生成的脉冲响应（指数衰减噪声）做卷积。

BGM 是 132 BPM、4 小节的原创 acid-jazz 循环：`Dm7 → G7 → Cmaj7 → A7`，walking bass（三角波 + 低通）+ FM 电钢切分 + ride 镲 + 2/4 拍军鼓，带轻微 swing，16 分音符 lookahead 调度。

> 之所以不用现成素材：原声属于 Atlus，且第三方平台音频无法直接取用。这里只借鉴"短促电子提示音 + 磁带噪底 + 爵士"的**听觉风格**。

## 性能与兼容

- 目标 60fps：单张 1024 阴影贴图区、`devicePixelRatio` 上限 2、贴图按需生成并缓存。
- 竖屏自动换 `37°` 俯角与出血系数，UI 在 `≤860px` 重排（顶部胶囊压成一行、阅读卡全宽）。
- 首帧会有一层加载遮罩，`buildAtlas()` 完成后淡出。

## 已知限制

- 角色是 Canvas 画的**纸片化卡通**，不是 P5 原画精度；风格是"纸艺剪贴"，不追求立绘还原。
- 第 3 章的"书之屋"屋顶偏凉亭感，不如原设的巨书感强。
- 第 4 章风车只有叶片可拖，塔身与时针纯装饰。
- 音效是合成味的，和 P5 原声比必然"电子"一些。

## 从提示词到成品

完整过程留在两个文档里：

- [`docs/PROMPT.md`](docs/PROMPT.md) —— 逐字保存的提示词：最初那份英文需求、二次创作（换成 P5 角色）、以及每一轮修复的口语指令。
- [`docs/DEVLOG.md`](docs/DEVLOG.md) —— 排障记录：8 个真实踩过的坑，每个都写了现象、根因、修法。

一句话流程：**英文需求 → 概念图/部件图 → 贴图集 + 纸偶装配 → 五章场景 → 翻页与折叠 → 交互层与拾取 → 音效 → 手机适配 → 回归验证**。

## 版权

- **代码**：MIT，见 [`LICENSE`](LICENSE)。内置的 three.js r155 同样是 MIT。
- **同人内容**：角色、组织、世界观来自《女神异闻录 5》（© Atlus / SEGA），本仓库为非商业的同人练习，与版权方无关。若要商用，请自行替换美术与命名。
- 仓库内所有图像与音频均为**代码即时生成**，不包含任何来自游戏的原始素材。
