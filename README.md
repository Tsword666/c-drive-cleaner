# C盘清理软件

科幻 HUD 风格的 Windows 磁盘空间分析工具，类似 WizTree：扫描 C 盘、按大小列文件夹、方块图可视化。

**先免费试用，不收费，不用注册，不上传你的数据，本地运行。**

## 它能干什么

1. **扫描**：点「开始扫描」，告诉你 C 盘哪里最大、是什么软件、占了多少，全用人话写，不说术语。比如网易 MuMu 模拟器、微软 Office、腾讯软件，写得清清楚楚。
2. **清理**：只清安全垃圾——临时文件、系统临时文件、系统更新残留、Chrome 缓存、Edge 缓存、回收站。清之前先给你看清单（每类多大、回收站里有什么），点确认才动手。
3. **搬家**：把微信文件、下载文件夹、桌面搬到 D 盘。搬之前检查 D 盘空间够不够、微信关了没有；先复制到 D 盘、核对大小没错再删 C 盘原来的，最后留一个链接，软件还能按老路找到文件。

## 界面

- 背景纯黑偏蓝 `#05070d`，淡网格线 + 缓慢移动的扫描光带
- 主色霓虹青 `#00f0ff`，辅色电光紫 `#a855f7`，C 盘快满用霓虹橙 `#ff6b00`
- 卡片半透明毛玻璃 + 发光细边框 + 四角折角装饰
- 标题 Orbitron，数字 JetBrains Mono 等宽，中文微软雅黑
- 顶部：发光环形进度条 + 大号数字（已用 / 剩余 / 总共）
- 左侧：文件夹列表，每行带横向能量条；右侧：方块图（treemap），深色底 + 霓虹描边
- 动画：开机线条绘制、雷达扫描圈、数字滚动、列表故障闪烁出现、方块图从中心点亮、悬停方块发光放大 + HUD 信息框

技术栈：**Electron + React + Tailwind CSS + Framer Motion + Vite**

## 怎么用（直接下 exe，不用装 Node）

**Windows 程序在 Releases 里，不在这个仓库的文件列表里，因为它有 106 MB，太大了。**

1. 打开本仓库右边的 **Releases**，下载最新的 `C盘清理小助手 HUD.zip`（或同名 exe 包）。
2. 解压出来，双击里面的 `C盘清理小助手 HUD.exe` 就能打开。
3. 第一次打开，Windows 可能会弹「Windows 已保护你的电脑」，点「更多信息」，再点「仍要运行」就行——这不是病毒，是软件没花钱买证书。
4. 最好右键 exe 选「以管理员身份运行」，清理和搬家才不会因为权限失败。
5. 先点「开始扫描」，数字对了再点清理和搬家。搬家前记得先关掉微信。

## 安全规则（不会改）

- **绝不搬已装好的软件**（比如 MuMu、Office）：搬软件会把软件弄坏，售后没法管。只会告诉你哪个软件最大，不玩了请卸载，想换盘请重装到 D 盘。
- **绝不删你的文件、聊天记录、系统文件**：清理只删上面列出的 5 类安全垃圾 + 回收站。
- 清理、搬家前都会先给你看清单，点确认才动手；搬家是先复制核对再删，链接失败自动搬回，搬家记录写在 `D:\搬家\搬家记录.txt`。
- 第一次打开、还没扫描前，显示的是演示数据，界面会明确标出“演示数据”；扫描成功后自动换成真实数据，标出“真实数据”。

## 从源码运行（给想改代码的人）

1. 装 Node.js LTS（https://nodejs.org/zh-cn），勾上 Add to PATH。
2. 把这个仓库放到纯英文、无空格的路径，例如 `D:\c-drive-cleaner`。
3. 在文件夹里打开 cmd，运行 `npm install`（慢就换淘宝镜像：`npm config set registry https://registry.npmmirror.com`）。
4. 启动：`npm run dev`，等几秒弹出黑底霓虹窗口。
5. 打包成 exe：`npm run build`，打好的 exe 在 `dist/` / `release/` 里。

## 文件说明

```
  package.json            依赖和启动脚本
  vite.config.js          Vite 配置（端口 5173）
  tailwind.config.js      Tailwind 主题：霓虹青 / 电光紫 / 霓虹橙
  postcss.config.js       Tailwind + Autoprefixer
  index.html              入口，引入 Orbitron / JetBrains Mono 字体
  electron/
    main.js               Electron 主进程：建窗口、加载页面、调 PowerShell 扫描/清理/搬家
    preload.js            安全桥：只暴露 window.hud.scanDisk() / cleanDisk() / moveFolders()
    scripts/
      scan.ps1            真实扫描：C 盘总览 + 大文件夹 + Program Files 钻取 + 清理/搬家候选（只读）
      clean.ps1           安全清理：只清 5 类安全垃圾 + 回收站
      move.ps1            安全搬家：只搬微信文件/下载/桌面，先复制核对再删、留链接、失败搬回
  src/
    main.jsx              React 入口
    App.jsx               主界面：背景、开机动画、左右布局、状态栏、清理/搬家确认框、操作记录
    index.css             Tailwind + 毛玻璃卡片、网格、glitch、按钮光晕
    data/fakeData.js      演示数据回退：只有真实接口不可用时才用，界面会标出“演示数据”
    lib/
      realData.js         真实扫描结果 -> 界面文件夹数据（软件名映射与 Cleaner.ps1 一致）
      hudApi.js           window.hud 调用封装（无 Electron 时返回失败，由 App 回退演示数据）
      treemapLayout.js    方块图布局：面积严格按大小算（squarified treemap）
    components/
      BootAnimation.jsx   开机动画（线条从中心向外画框架）
      RadarScan.jsx       雷达扫描圈
      TopOverview.jsx     顶部总览：环形进度条 + 滚动大数字 + 扫描/清理/搬家按钮
      FolderList.jsx      左侧文件夹列表（能量条 + glitch 逐行出现）
      Treemap.jsx         右侧方块图（从中心点亮展开 + 悬停放大发光）
      HudTooltip.jsx      悬停 HUD 信息框（文件名、大小、路径）
```

## 常见问题

| 问题 | 怎么办 |
|---|---|
| `node` 不是内部命令 | Node 没装好或 PATH 没生效，重装 LTS 并勾 Add to PATH，重启电脑再试 |
| `npm install` 很慢 / 超时 | 换淘宝镜像：`npm config set registry https://registry.npmmirror.com` 再装一次 |
| `npm run dev` 报错说端口 5173 被占 | 关掉其他占 5173 的程序，或改 `vite.config.js` 里的端口 |
| 窗口打开是白屏 | 等几秒；还白就按 `F12` 看控制台报错 |
| 字体没加载出 Orbitron | 需要联网加载 Google Fonts；没网时会回落到微软雅黑，不影响使用 |
| 真实扫描没成功，显示演示数据 | 先右键 exe 选「以管理员身份运行」再点扫描；界面上的报错会写出真正的原因 |
