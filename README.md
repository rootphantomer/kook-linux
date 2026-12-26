# KOOK Linux Desktop

基于 Electron 将 [https://www.kookapp.cn/](https://www.kookapp.cn/) 封装为 Linux 原生桌面应用，输出 AppImage 与 deb（x64 / arm64）。

## 快速开始

```bash
npm install          # 安装依赖（Electron 二进制按镜像下载）
npm start            # 开发运行（electron .）
npm run check        # 语法校验 + 权限/URL 白名单断言 + 离线页脚本语法校验
npm run build:linux  # 打包 AppImage + deb（x64 + arm64）到 dist/
```

无 GUI 的 Linux 环境启动需要 `--no-sandbox`：

```bash
xvfb-run -a npx electron --no-sandbox .
```

## 产物校验

打包后可运行（需先 `npm run build:linux`）：

```bash
npm run test:smoke                           # 离线页冒烟测试
npm run test:fuses                           # Electron Fuses 校验
KOOK_ARCH=arm64 npm run test:fuses           # 校验 arm64 产物
xvfb-run -a npm run test:boot                # 启动 8 秒不崩
KOOK_BOOT_ARGS="--no-sandbox --disable-gpu" xvfb-run -a npm run test:boot
```

## 行为说明

- **持久化登录态**：所有窗口与 session 使用 `persist:kook` 分区，重启后 cookie / sessionStorage / IndexedDB 保留。
- **单窗口 + 托盘**：关闭窗口隐藏到托盘，托盘菜单「退出」才真正退出；单实例锁防止开多个进程。
- **导航白名单**：仅 `https://www.kookapp.cn` 与 `https://kookapp.cn` 留在应用内；其余 http(s) 链接交给系统浏览器，`file:` / 自定义 scheme 一律拒绝。
- **权限默认拒绝**：只对可信来源放行语音/视频、屏幕共享、扬声器选择、通知、写剪贴板、全屏；硬件访问仍由 Linux 系统层把关。
- **离线页**：加载失败时展示本地 `offline.html`，手动点击重试回主域名；不监听 `online` 事件，避免离线死循环。
- **无自动更新**：Linux 版不走 `electron-updater`，升级请手动下载新包。

## 目录结构

| 路径 | 职责 |
| --- | --- |
| `main.js` | 主进程（窗口、托盘、权限、导航、下载、崩溃恢复、窗口状态持久化） |
| `lib/security.js` | URL / 权限判定纯函数，供 `scripts/check-permissions.js` 断言 |
| `preload.js` | 预加载脚本（保留 contextBridge 扩展位） |
| `offline.html` | 离线提示页，重试目标为页面内常量 |
| `assets/icon.png` | 官方 KOOK 图标（512×512） |
| `scripts/` | 语法、权限、fuses、启动与离线页校验脚本 |
| `.github/workflows/ci.yml` | Linux 构建与校验流水线 |
