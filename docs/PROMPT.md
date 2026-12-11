# 提示词存档 · Prompt Log

这份文档按时间顺序保存整个项目**真实使用过的提示词**，不做润色。它既是复现说明，也是一份"一个网页从需求到成品要经过几轮对话"的样本。

> 说明：第 1 条是逐字原文（英文），其余是中文口语指令的原文。所有产物都是模型 + 用户来回迭代出来的，不是一次成型。

---

## 1. 最初的英文需求（逐字，未删改）

这份是整个项目的地基，来自用户提供的一屏英文提示词。

```text
Build an interactive 3D pop-up storybook as one web page with three.js: an open book on a dark green table whose paper pages you turn by hand while low-poly paper dioramas fold flat and pop up again.

Two stages. 1) Art: use image generation for a concept painting of the open book, and a parts sheet on white: each character a flat faceted cut-card puppet with a thick cream border, split into spaced parts (head, eyes, body, feet, tail, paw, prop). Show me both before building. If image generation is unavailable, draw the sheet on a canvas and carry on. 2) Build: cut the sheet into a texture atlas (rect and pivot per part) and rig each character as a puppet of textured cards; heads tilt, tails swish, feet shuffle as they bob. Build all scenery as low-poly geometry in code.

Look: full-window canvas, table #27483f with a dark vignette, warm light from the upper left, soft shadows. Always a book on a table, never a landscape: camera 30° down from the reader's seat, book 95% of window width, far edge at 45% height, page stack, spine, red-brown cover edge and red ribbon visible. Each spread is a hand-coloured map with rounded regions, a dashed path, an italic region name and "PLATE 0N". All matte, faceted paper in muted colours (terracotta, mustard #e9b03, sage, pine, cream #f3e6c4).

Five chapters, one dense diorama per spread (30-50 pieces): paper mountains along the far edge, 6-10 trees, grass, flowers, a cottage, a sun and cloud on paper sticks, and a big landmark centre-right (at least a third of frame height); keep the upper left clear for the title. Pip, an orange fox with a red scarf and green satchel, stands on the near half of every spread, a sixth of frame height, beside an equally big companion.

1. The Bell Gate (meadow, owl): gatehouse with red roof and flag. Click the bell: it swings and the doors open.

2. The Rope Bridge (river, frog): timber towers, sagging bridge with a gap, bunting. Click it: missing planks slide in.

3. The Book House (sandy wood, mouse): library with a giant open book as roof. Click the roof: pages flutter.

4. The Windmill (wheat, hedgehog miller): stone mill, red cone roof, lattice sails. Drag a sail: it spins and slows with inertia.

5. The Lighthouse (night, sailor penguin): table turns #1d3437; moon, stars, sea, rocks, striped lighthouse, red sailboat, gulls. Click the red lever: the lamp flashes twice and the boat answers twice.

Page turning is the heart of it. Drag the right page left to go forward, the left page right to go back. The subdivided sheet curls around a moving fold, casts a shadow and shows the next print on its back. Pop-ups fold flat as their page lifts; the next ones spring up with a small overshoot, back pieces slightly later. Release past halfway to finish in about 0.9 s, otherwise it falls back. Dragging the table rotates the book about 25° and eases back.

Interface in a heavy serif (Iowan Old Style or Georgia 800-900, cream #fbf3d0). Top left: book icon, "The Paper Island", tiny letter-spaced "A POP-UP STORY". Top right: dark pills "Reset view", sound (WebAudio rustle, off by default), "Map". Upper left: "CHAPTER 04 / 05", a large title (about 64 px), italic region name, short gold hint. Bottom left: "PIP'S JOURNEY", one story line, "Read this page". Bottom right: dark panel with "DRAG THE PAGE TO TURN", "04 / 05", arrows and a five-dot slider that scrubs the turn continuously. Arrow keys turn pages. "Read this page" slides in a cream card: title, short story, "PIP'S NOTEBOOK" note, a mustard button that triggers the prop. "Map" opens an island map with five numbered pins; clicking one turns there. Each chapter has a hash (#gate, #bridge, #library, #mill, #lighthouse) that works with Back. Story: Pip carries a light to the lighthouse.

60 fps on a laptop, usable on a phone. Ask me before downloading three.js, then save it in the project so the page works offline. Build in a new folder in the current project, open it in the browser and check it works.
```

**这份提示词里最有用的四句**（值得抄进自己的 spec）：

1. `Always a book on a table, never a landscape` —— 一句话防住了"摄像机飞进场景"这个最常见的跑偏。
2. `book 95% of window width, far edge at 45% height` —— 把构图写成了可测量的数字，而不是形容词。
3. `Page turning is the heart of it.` + 完整手感描述（过半松手 / 0.9s / 过冲 / 后排骨牌式延迟）—— 交互是重点，就明确说"这是重点"。
4. `Ask me before downloading three.js, then save it in the project so the page works offline` —— 把"离线可用"写成了硬约束，避免了外链 CDN。

---

## 2. 二次创作：换成《女神异闻录 5》角色

原始设定里的主角是橘狐 Pip。用户希望用 P5 的角色与场景，并提供了官方截图作形象参考。

```text
帮我根据女神异闻录的角色形象来做这个立体书，将人物换为女神异闻录里面的人物，
参考我给你的图片和链接 https://v.douyin.com/bMPQOTwnSdc/
```

```text
根据我给你的图片来设置人物形象和内容，是女神异闻录里面的人物形象
（附 3 张 P5 官方截图：Joker / 杏 / 摩娜风格）
```

**改动映射**：

| 原始 | 替换为 |
| --- | --- |
| The Paper Island / A POP-UP STORY | 怪盗立体书 / PERSONA 5 · A POP-UP STORY |
| Pip（橘狐 + 红围巾 + 绿挎包） | Joker（黑发、黑风衣、面具）+ 各章同伴 |
| The Bell Gate（猫头鹰） | 秀尽学园·校门（Joker + Crow + Morgana） |
| The Rope Bridge（青蛙） | 天桥·河（Joker + Skull） |
| The Book House（老鼠） | 美术馆·书之屋（Joker + Fox） |
| The Windmill（刺猬） | 时钟塔·齿轮（Joker + Queen） |
| The Lighthouse（企鹅水手） | 东京塔·夜（Joker + Panther） |
| PIP'S JOURNEY | 怪盗的旅程 |

> 这一步的经验：**不要重新描述一遍整个需求**。保留原 spec 当"宪法"，只写"哪些字段被替换"，模型才不会把已经定好的构图、Cinema 参数、章节结构又改一遍。

---

## 3. 交互修复：点上去没反应

用户第一次实际点击后的反馈，只有一句：

```text
这个如何点击，观看，为什么点上不动
```

这一句触发了后面最长的排障（详见 [`DEVLOG.md`](DEVLOG.md)），最终定位到三个独立原因：隐藏地图层吞指针事件、单击书页不翻页、以及所有立体件的折叠曲线算出 `NaN` 导致整组被永久隐藏。

修复完成后又补了一轮：

```text
请继续执行任务
```
（上一轮因网络 502 中断，用于续跑收尾。）

---

## 4. 运行问题：这个界面怎么跑

用户直接双击 `index.html` 后看到一屏报错：

```text
（截图：ERROR / A history state object with URL ... cannot be created in a document with origin 'null'）
如何运行这个界面
```

两件事同时出问题：`file://` 与沙盒 `srcdoc` 环境下 `history.pushState` 必抛 `SecurityError`；以及预览面板本身把异常渲染成了整页 ERROR。修法与运行方式见 README 的「快速开始」。

---

## 5. 音效

```text
帮我添加关于女神异闻录的音效，音效结合这个来 https://v.douyin.com/Ap1ca_RVeC8/
```

抖音页面对外只能拿到"请在抖音内观看"的壳，拿不到音频流；且原声是 Atlus 版权素材。于是改为**按听觉风格合成**：短促电子提示音、磁带噪底、纸张翻动、机械咔哒 + 原创 acid-jazz 循环。全部 WebAudio 现场生成，仓库里没有一个音频文件。

---

## 6. 归档

```text
帮我整理上述步骤，并整理提示词和代码，我想要放入 github 上面
```

也就是当前这份 README + `docs/PROMPT.md` + `docs/DEVLOG.md` + 截图 + `LICENSE` 的由来。

---

## 复现建议

如果你要拿这套提示词去生成自己的版本，建议按这个顺序喂：

1. **规格**（第 1 条全文）—— 一次给全，别挤牙膏。
2. **风格替换**（第 2 条格式）—— 只说差异，不重述整体。
3. **让它先跑起来** —— 要求"打开浏览器并截图自检"，比让它"确认无误"有效得多。
4. **只报现象，不猜原因** —— "点上不动"这种描述，比"我觉得是 raycaster 的问题"更容易被查出真因。
5. **一次只改一类** —— 交互、性能、美术分开提，回归范围才可控。
