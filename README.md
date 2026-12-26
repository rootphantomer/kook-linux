<div align="center">
  <p><img src="assets/icon.png" width="120" alt="KOOK 图标" /></p>
  <p><strong>KOOK Linux Desktop</strong></p>
  <p>把 <a href="https://www.kookapp.cn">www.kookapp.cn</a> 装进一个 Linux 原生窗口。语音、屏幕共享、组队社区与登录态留在同一个应用里。</p>
  <p>
    <a href="https://github.com/rootphantomer/kook-linux/releases"><img src="https://img.shields.io/github/v/release/rootphantomer/kook-linux?style=flat-square" alt="Latest release" /></a>
    <a href="https://github.com/rootphantomer/kook-linux/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/rootphantomer/kook-linux/ci.yml?branch=main&style=flat-square" alt="CI status" /></a>
    <img src="https://img.shields.io/badge/Linux-x64%20%7C%20arm64-blue?style=flat-square" alt="Linux x64 and arm64" />
    <img src="https://img.shields.io/badge/Electron-45-0a9b8f?style=flat-square" alt="Electron 45" />
    <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="MIT license" />
  </p>
  <p><sub>仅 Linux 目标：Electron 壳只负责窗口、权限、托盘、下载与崩溃恢复，业务界面全部由 KOOK 网页处理。</sub></p>
</div>

KOOK Linux Desktop 是一个 Electron 壳，只负责窗口、权限、托盘、导航与文件下载；业务界面全部交给 `www.kookapp.cn`。本文件覆盖安装、开发、打包、发布与已知限制。

## 为什么是 KOOK Linux Desktop？

<table>
  <tr>
    <td width="50%" valign="top">
      <p><strong>登录态是持久的。</strong> 所有窗口与 session 都使用 <code>persist:kook</code> 分区，Cookie、SessionStorage 与 IndexedDB 跨启动保留。重启应用不会退回登录页。</p>
    </td>
    <td width="50%" valign="top">
      <p><strong>权限按需申请。</strong> 来源必须是 <code>https:</code> 且主机名精确命中 <code>kookapp.cn</code> / <code>www.kookapp.cn</code>；麦克风、摄像头、屏幕共享等权限由页面使用时触发，不由壳提前弹出。</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <p><strong>窗口不打扰。</strong> 关闭窗口即隐藏到系统托盘；位置与大小防抖保存并在下次启动时校验屏幕范围；渲染进程崩溃会在 60 秒内最多自动恢复 3 次。</p>
    </td>
    <td width="50%" valign="top">
      <p><strong>边界写得清楚。</strong> 外链交给系统浏览器且协议白名单只含 http / https / mailto / tel；页面导航只在 KOOK 域名内跳转；断网显示本地离线页，重试固定回首页。</p>
    </td>
  </tr>
</table>

**单窗口。** `setWindowOpenHandler` 一律拒绝新窗口；白名单域名通过 `mainWindow.loadURL()` 留在当前窗口，其他链接才交给系统浏览器。**屏幕共享按系统能力回退：** Linux 没有 macOS 的系统选择器 API，`setDisplayMediaRequestHandler` 触发时回退为共享第一块屏幕（Wayland 还需要 `xdg-desktop-portal` + PipeWire）。**诚实说明限制：** 应用未签名、不启用自动更新，Electron 层放行权限不等于拿到硬件，麦克风 / 摄像头仍由 Linux 音频与桌面会话把关。

## 安装

| 平台 | 包 | 说明 |
| --- | --- | --- |
| Linux x64 | `KOOK-*-linux-*.AppImage` | 免安装 AppImage，适用 x64 桌面 Linux |
| Linux arm64 | `KOOK-*-linux-*.AppImage` | 免安装 AppImage，适用 arm64 桌面 Linux |
| Linux x64（Debian 系） | `KOOK-*-linux-*.deb` | Debian / Ubuntu 的 `.deb` 安装包 |
| Linux arm64（Debian 系） | `KOOK-*-linux-*.deb` | Debian / Ubuntu 的 `.deb` 安装包 |

从 [Releases](https://github.com/rootphantomer/kook-linux/releases) 下载对应架构的包：

```sh
# AppImage（免安装）
chmod +x KOOK-*-linux-*.AppImage   # 按实际文件名替换
./KOOK-*-linux-*.AppImage

# Ubuntu / Debian 的 .deb
sudo apt install ./KOOK-*-linux-*.deb
```

Ubuntu 24.04 的 AppImage 需要 FUSE 2 运行时（`sudo apt install libfuse2t64`）；装不了时也可以 `./KOOK-*-linux-*.AppImage --appimage-extract-and-run`。Linux 包在 Ubuntu 24.04 CI 上构建与验证；Wayland 屏幕共享需要系统的 `xdg-desktop-portal` + PipeWire。

> **关于自动更新**
> Linux 版**不启用自动更新**（无 `electron-updater`，AppImage 替换与 deb 提权安装都尚未接入）：请到 [Releases](https://github.com/rootphantomer/kook-linux/releases) 手动下载新版覆盖安装。

## 快速开始

1. 下载与架构匹配的 AppImage 或 `.deb`（命令见上）。
2. AppImage 先 `chmod +x`；首次启动若需要 `--no-sandbox`（无 root setuid 的容器 / CI 环境），用 `./KOOK-*.AppImage --no-sandbox`。
3. 登录 KOOK；麦克风、摄像头、屏幕共享由网页按需申请，硬件授权由 Linux 桌面会话处理。
4. 关闭窗口只是隐藏到托盘；需要真正退出时使用托盘菜单的「退出」。
5. 断开网络时会看到本地离线页；点「重试」回到 `https://www.kookapp.cn/`。

## 功能

### 语音、视频与屏幕共享

权限判定集中在 `lib/security.js`，是纯函数并由 `scripts/check-permissions.js` 断言。来源必须精确匹配 KOOK 域名；放行项为 `media`、`display-capture`、`speaker-selection`、`notifications`、`clipboard-sanitized-write`、`fullscreen`，其余一律拒绝。`setPermissionRequestHandler` 与 `setPermissionCheckHandler` 同时挂载，避免出现「检查通过、请求被拒」。Electron 层放行不等于拿到硬件，麦克风 / 摄像头 / 录屏仍由 Linux 音频与桌面会话（PulseAudio / PipeWire、X11 / Wayland）把关。

### 窗口与托盘

窗口位置写入 `app.getPath('userData')/window-state.json`（Linux 通常为 `~/.config/KOOK/window-state.json`；路径在 `app.whenReady()` 后才求值）；尺寸需 ≥ 400×300，坐标必须用 `screen.getAllDisplays()` 校验仍落在某块显示器内。Linux 托盘使用 `assets/icon.png` 缩到 16×16 的彩色图标（StatusNotifierItem 不支持 macOS 模板图语义，GNOME 需安装 AppIndicator 扩展才显示托盘），菜单为「打开 KOOK / 退出」。生产模式用 `Menu.setApplicationMenu()` 覆盖默认菜单屏蔽 DevTools / Reload；development 保留默认菜单。

### 下载、通知与离线

下载走 `will-download`，暂停后弹出系统保存对话框，由用户指定路径再继续，不静默丢弃，并过滤远端文件名中的路径分隔符。离线页由 `loadFile()` 加载真实的 `offline.html`，重试目标是页面内常量 `RETRY_URL`，不接收外部参数；`file://` 加载失败时回退到 `loadURL(APP_URL)`，并由 `offlinePageBroken` 标志避免死循环。不监听 window `online` 事件自动重连。

## 从源码构建

要求：Ubuntu 24.04（CI 验证的 Linux 环境）、Node 22（CI 使用 22）、npm。

```sh
git clone https://github.com/rootphantomer/kook-linux
cd kook-linux
npm ci
node node_modules/electron/install.js  # 若 npm 拦截了 install 脚本，补下载 Electron 二进制
npm start
```

常用命令：

```sh
npm run check          # main.js / preload.js 语法 + offline.html 内联脚本 + 权限矩阵断言
npm run test:smoke     # Electron 内跑离线页冒烟测试
npm run build:linux    # 输出 AppImage + deb（x64 + arm64）
npm run test:fuses     # 校验打包产物的 Electron Fuses
npm run test:boot      # 启动打包产物 8 秒，确认不崩
npm run clean          # 清理 node_modules 与 dist
```

> 无头环境下 `test:smoke` / `test:boot` 需要 X 显示，用 `xvfb-run -a`；CI 里 `test:boot` 通过 `KOOK_BOOT_ARGS='--no-sandbox --disable-gpu'` 调参（runner 的 chrome-sandbox 没有 root setuid，只影响 CI 测试）。`KOOK_ARCH=arm64 npm run test:fuses` 可校验 arm64 产物。

> `npm run build:linux` 只做验证，不作为常规检查的一部分；所有需求完成并明确确认后再执行。

### 发布

在 GitHub 上创建并发布一个 `vX.Y.Z` release，`.github/workflows/release.yml` 会在 `ubuntu-24.04` 上执行 `check → build:linux → test:fuses → test:boot`，再把 `dist/` 下的 AppImage / deb（x64 + arm64）上传到该 release。`.github/workflows/ci.yml` 在任意分支 push / PR 上跑同样的验证，只验证不发版。所有 `actions/*` 都 pin 到 commit SHA，改动时须同步注释。

## 安全

- 默认拒绝：来源必须是 `https:` + `kookapp.cn` / `www.kookapp.cn`，精确匹配主机名，`www.kookapp.cn.evil.com` 一类会被拒。
- 外部协议白名单：`http:` / `https:` / `mailto:` / `tel:`；不要改成「非白名单就 openExternal」，`file:`、`smb:`、自定义 scheme 都不能交给系统执行。
- Electron Fuses 关闭 `runAsNode`、`NODE_OPTIONS`、`--inspect`，并开启 `onlyLoadAppFromAsar` + `enableEmbeddedAsarIntegrityValidation`；asar 被篡改会启动失败。
- 渲染进程崩溃按 60 秒滑动窗口计数，超过 3 次停止重试并显示离线页；不要在 `did-finish-load` 里重置计数器。
- 未签名是已知风险：没有代码签名，系统不会对 binaries 做来源校验；彻底修复需要签名，否则离线页与 Fuses 是本地可做的全部约束。

## 项目结构

| 路径 | 内容 |
| --- | --- |
| `main.js` | 主进程：窗口、托盘、权限、导航、下载、崩溃恢复、窗口状态 |
| `lib/security.js` | URL / 权限判定纯函数 |
| `preload.js` | 预加载脚本，当前为空，保留 contextBridge 扩展位 |
| `offline.html` | 本地离线页，重试目标写死在页面内 |
| `package.json` | npm scripts 与 electron-builder 配置 |
| `scripts/` | 语法 / 权限断言、离线页冒烟、fuses 与启动校验 |
| `.github/workflows/ci.yml` | push / PR 验证流水线 |
| `.github/workflows/release.yml` | release 发布后构建并上传产物 |
| `assets/icon.png` | 官方 KOOK 图标（512×512 RGBA），同时用作 Linux 图标与托盘图标 |
| `assets/icon-256.png`, `assets/icon-512.png` | 其他尺寸的图标资源 |

窗口状态文件位于 `app.getPath('userData')/window-state.json`（Linux 通常 `~/.config/KOOK/`），删除后可恢复默认窗口大小与位置。

## 故障排查

- **窗口跑出屏幕**：删除 `~/.config/KOOK/window-state.json`（或对应 `app.getPath('userData')` 下的 `window-state.json`），下次启动会重置到默认位置。
- **Linux AppImage 提示 FUSE 错误**：Ubuntu 24.04 安装 `libfuse2t64`，或加 `--appimage-extract-and-run` 直接解包运行。
- **Linux 托盘图标不显示**：GNOME 需安装 AppIndicator 扩展；再次启动 KOOK 会通过单实例锁唤起已有窗口。
- **Linux 屏幕共享**：当前回退为共享 `desktopCapturer` 返回的第一块屏幕；Wayland 需要系统的 `xdg-desktop-portal` 与 PipeWire 才能捕获，要让用户选窗口需另做选择器 UI。
- **麦克风 / 摄像头不可用**：Electron 层放行权限后仍需 Linux 音频与桌面会话授权，检查 PulseAudio / PipeWire 与桌面门户设置。
- **断网页面循环跳转**：不要给 `offline.html` 加 `window.online` 自动重连；`navigator.onLine` 是弱指示，会误触发并和 `did-fail-load` 形成死循环。
- **无 GUI 环境启动失败**：用 `xvfb-run -a`，容器 / CI 里再加 `--no-sandbox`。

## 参与贡献

Issues 与 PR 欢迎。大改动先开 issue 讨论方案；提交前运行：

```sh
npm run check
npm run test:smoke
```

涉及 `main.js` 时再跑 `npm run build:linux` 与 `npm run test:fuses` / `npm run test:boot`，但只在改动完成并确认后执行。

## 许可证

MIT，见 [LICENSE](LICENSE)。
