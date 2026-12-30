# Nightfall Hub

[Русский](README.md) · [English](README.en.md) · [简体中文](README.zh-CN.md)

Nightfall 项目的免费中心：版本发布、安装、更新、图库、文档和技术支持。

- [打开 Nightfall Hub](https://nikolai752.github.io/nightfall-hub/)
- [官方频道](https://t.me/nightfall_openwrt) · [社区](https://t.me/nightfall_openwrt_community)

## 功能

- 自适应 Nightfall 界面，电脑端充分利用屏幕宽度，手机端提供紧凑底部导航，支持浅色和深色主题。五个主要栏目和动态页面支持键盘、触摸与返回操作。
- 使用公开的 GitHub API 分别验证 OpenWrt、Relay 和 Doctor 的稳定版本。无法验证时显示带日期的快照。指南和存档动态始终指向已核实的版本。
- 指南针对 OpenWrt 25.12 和 Nightfall v1.33.5。新安装、TAR 和固件内置 APK 分别采用不同方式。其他版本的兼容性尚未确认，请勿在已注册的 APK 软件包上直接安装 TAR。
- 诊断命令仅用于读取数据。反馈请填写已安装的版本（如已知），而不是最新公开版本。草稿仅保存在内存中，必须手动发送；无法访问剪贴板时仍可手动选中并复制。
- 支持俄语、英语和简体中文。初始语言由浏览器决定，用户选择的语言保存在本地。常见问题搜索及已核实的指南链接支持三种语言。
- 六张公开演示截图：LuCI 概览、资源监视器、设备详情、移动端界面、动态四季及雪人工坊。支持放大和查看原图。
- 主题默认跟随 Telegram 或浏览器，也可手动选择。小程序遵循客户端支持的安全区域和返回按钮；无需 Telegram SDK 也可作为普通网页使用。

## 数据和图片

无需账号、分析服务、应用服务器或付费 AI。仅在本地存储主题和语言设置。Hub 不读取 Telegram 身份或个人资料。外部链接和反馈仅由用户操作触发。版本检查通过公开的 GitHub API 完成，不使用凭据。作为小程序启动时会额外加载 Telegram 官方 SDK。

图库缩略图随 Hub 一同提供。来源为使用模拟数据的公开 [Nightfall 功能展示](https://github.com/Nikolai752/nightfall-openwrt/blob/v1.33.5/docs/SHOWCASE.zh-CN.md)、[动态四季](https://github.com/Nikolai752/nightfall-openwrt/blob/v1.33.5/docs/media/seasons-v1.33.3.jpg) 和 [雪人工坊](https://github.com/Nikolai752/nightfall-openwrt/blob/v1.33.5/docs/media/showcase-v1.33.3/snow-workshop-desktop.jpg)。

## 本地运行与测试

静态文件 `index.html` 和 `assets/`，无需构建、令牌或应用服务器。可直接打开 HTML 文件，或在项目根目录运行 `python3 -m http.server 8000`。GitHub Pages 提供 `main` 分支根目录中的页面。

Telegram 深度链接仅接受以下路由：`projects`、`gallery`、`docs`、`support`、`news`、`install`、`update`、`diagnose`、`report`。未知参数将被忽略；普通浏览器可使用 `?page=gallery`。无需 Telegram initData 或凭据。

浏览器测试模拟 GitHub 和 Telegram，不需要 Telegram 账号或路由器。

```sh
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium webkit
HUB_BROWSER=chromium node tests/hub-smoke.cjs
HUB_BROWSER=webkit node tests/hub-smoke.cjs
```

可使用 `HUB_EXECUTABLE` 指定已安装的浏览器。测试覆盖两种主题下的六个页面与所有支持流程（俄语八种屏幕尺寸，英语、中文各四种尺寸），以及图库、项目导航、键盘、剪贴板、版本回退和 Telegram SDK 行为。模拟测试不能替代 Telegram 客户端上的实际测试。
