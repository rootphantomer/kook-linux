# CLAUDE.md

## 项目性质

Electron 桌面封装：把 `https://www.kookapp.cn` 装进 Linux 原生窗口，产物为 AppImage + deb（x64 / arm64）。主进程逻辑全部在 `main.js`，渲染进程不写业务代码，由 KOOK 网页处理。仅 Linux 目标。

**技术栈**：Electron 45 + electron-builder 26 + @electron/fuses 2。无自动更新依赖。

## 常用命令

```bash
npm install          # 安装依赖
npm start            # 开发运行
npm run check        # main.js/preload.js 语法 + offline.html 内联脚本语法 + 权限矩阵断言
npm run test:smoke   # 离线页冒烟测试（Electron 内跑）
npm run build:linux  # 输出 AppImage + deb（x64 + arm64）
npm run test:fuses   # 校验打包产物的 Electron Fuses
npm run test:boot    # 启动打包产物 8 秒，确认不崩
npm run clean        # 清掉 node_modules + dist
```

## 架构要点

### 单实例单窗口
只有一个 `BrowserWindow`（`mainWindow`）。关闭按钮 = 隐藏到托盘，`app.isQuitting` 为 true 才真正退出。托盘菜单「退出」设置该标记后 `app.quit()`。

### 持久化 Session
所有 `BrowserWindow` 和 `session.fromPartition` 使用 `persist:kook` —— 重启后登录态不丢，不要轻易换分区名。

### 文件职责
- `main.js` — 主进程（窗口、托盘、权限、导航、下载、崩溃恢复、窗口状态持久化）
- `lib/security.js` — URL / 权限判定（纯函数，无 Electron 依赖，可直接单测）
- `preload.js` — 当前为空，保留 contextBridge 扩展空间
- `offline.html` — 离线提示页，由主进程 `loadFile()` 加载，重试目标为页面内常量
- `assets/icon.png` — 官方 KOOK 图标（512×512 RGBA，来自 `https://img.kookapp.cn/assets/logo_1024.png`）
- `scripts/check-offline.js` / `scripts/check-permissions.js` / `scripts/smoke-offline.js` / `scripts/check-fuses.js` / `scripts/check-boot.js` / `scripts/lib/app-path.js`
- `.github/workflows/ci.yml` — Linux 验证 + 打包 + fuses/boot 校验

### 窗口状态持久化
`mainWindow` 位置/大小防抖 500ms 写入 `app.getPath('userData')/window-state.json`（路径在 `app.whenReady()` 内才求值）。读取时校验 `width/height ≥ 400×300`，并用 `screen.getAllDisplays()` 校验坐标是否仍落在某块显示器范围内。

### 权限策略
默认拒绝。放行规则集中在 `lib/security.js`，由 `scripts/check-permissions.js` 断言：

- 来源必须是 `https:` + `www.kookapp.cn` / `kookapp.cn`（精确 hostname 匹配）
- 权限限定在 `GRANTED_PERMISSIONS`：`media`、`display-capture`、`speaker-selection`、`notifications`、`clipboard-sanitized-write`、`fullscreen`
- 其余一律拒绝

两个 handler 必须同时接：`setPermissionRequestHandler` 与 `setPermissionCheckHandler`。来源兜底链：`details.securityOrigin` → `requestingOrigin` → `details.requestingUrl` → `webContents.getURL()`。

屏幕共享走 `setDisplayMediaRequestHandler`：Linux 没有 macOS 的系统选择器 API，handler 被调用时回退共享第一块屏幕（`desktopCapturer.getSources({ types: ['screen'] })`）；要让用户选窗口需另做选择器 UI。Electron 层放行 ≠ 拿到硬件，麦克风/摄像头仍由 Linux 音频与桌面会话把关。

### 导航策略
外链统一用 `shell.openExternal` 打开，仅 `https://www.kookapp.cn` 和 `https://kookapp.cn` 允许在 app 内导航（`will-navigate` 拦截非白名单 URL 转外部浏览器）。

交给系统浏览器的协议是白名单：`http:` / `https:` / `mailto:` / `tel:`（`ALLOWED_EXTERNAL_PROTOCOLS`），不要改成「非白名单就 openExternal」。`setWindowOpenHandler` 始终返回 `{ action: 'deny' }`，但白名单域名的处理与 `will-navigate` 不同：走 `mainWindow.loadURL(url)` 留在 app 内（代价是当前页面被替换且无法后退）。

### 崩溃恢复
`render-process-gone` 时 `webContents.reload()`，崩溃次数按 60 秒滑动窗口统计（`CRASH_WINDOW_MS` + `rendererCrashTimestamps`），超过 `MAX_RENDERER_RETRIES`（3 次）就停止重试并显示离线页。不要在 `did-finish-load` 里重置计数器。

### 离线页
`showOfflinePage` 用 `loadFile(OFFLINE_PAGE_PATH)` 加载真实 `offline.html`。重试目标写死 `RETRY_URL = 'https://www.kookapp.cn'`，**不要**通过 query 注入或用 `window.location.search` 赋值 `location.href`（CodeQL `js/xss`、开放重定向）。**不要**监听 window `online` 事件自动重连（`navigator.onLine` 是弱指示，会死循环）。`loadFile` 加载 `file://` 失败不会触发 `did-fail-load`，`.catch` 里退回 `loadURL(APP_URL)` 并置 `offlinePageBroken`，避免无限循环。

### 托盘与菜单
Linux 托盘用 `assets/icon.png` 缩到 16×16 的彩色图标（StatusNotifierItem 不支持 macOS 模板图语义），菜单为「打开 KOOK / 退出」。生产模式用 `Menu.setApplicationMenu()` 覆盖默认菜单屏蔽 DevTools / Reload；development 保留默认菜单。

### Electron Fuses
不要删 `build.electronFuses`：`runAsNode` / `NODE_OPTIONS` / `--inspect` 三类调试入口关闭，`onlyLoadAppFromAsar` + `enableEmbeddedAsarIntegrityValidation` 让 asar 被篡改时启动失败。改完 `main.js` 后先 `npm run check`，打包后跑 `npm run test:fuses` + `npm run test:boot`。

## 修改注意事项

- 改域名需同步改 4 处：`main.js` 的 `APP_URL`、`lib/security.js` 的 `ALLOWED_APP_HOSTS`、`offline.html` 的 `RETRY_URL`、`scripts/check-permissions.js` 与 `scripts/smoke-offline.js` 的断言。
- `package.json` 的 `build.linux.executableName` 为 `kook`，`scripts/lib/app-path.js` 按 `linux*-unpacked/kook` 定位产物；改名要同步。
- CI 用 Node 22，本地最好对齐；Linux CI runner 的 chrome-sandbox 无 root setuid，启动需 `--no-sandbox`。
