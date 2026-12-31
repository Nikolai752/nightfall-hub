# Nightfall Hub

[Русский](README.md) · [English](README.en.md) · [简体中文](README.zh-CN.md)

适用于浏览器及 Telegram 小程序的 Nightfall 免费项目中心。

- [打开 Nightfall Hub](https://nikolai752.github.io/nightfall-hub/)
- [官方频道](https://t.me/nightfall_openwrt) · [社区](https://t.me/nightfall_openwrt_community)
- [OpenWrt](https://github.com/Nikolai752/nightfall-openwrt) · [Relay](https://github.com/Nikolai752/nightfall-relay) · [Doctor](https://github.com/Nikolai752/nightfall-doctor)

## 功能

- 首页：三个项目的稳定版本、最新官方发布、动态及快捷操作。较早的 Telegram 公告保留在存档中。
- 发布中心：每个项目最多读取三页，每页十条发布记录；稳定版本详情包含日期、文件、大小、官方链接和更新日志。按文件类型区分 TAR/APK/IPK、签名和校验和；存在签名并不表示 Hub 已验证下载的文件。安装须手动按照指南执行。
- 经核实的 29 份 OpenWrt、Relay 和 Doctor 指南，包括更新日志、安装更新、常见问题、备份、APK、监控、季节、诊断和 WDS。内置阅读器支持目录、可滚动表格、复制、内部链接、图片及 GitHub 原文。按需加载已确认标签的完整文档；缺少翻译时明确标注原文语言，无法加载时显示已核实的备用版本或本地简要说明。
- 图库含 12 张公开演示图片，支持筛选、放大和查看原图，不使用私人路由器数据。
- 自助支持：路由器型号、OpenWrt 版本、安装方式、故障现象、只读诊断及报告预览。字段可选，草稿仅保存在内存中。尽可能遮盖常见 IP/MAC、令牌、密码及电子邮件；发送前请手动检查名称、SSID、路径和个人信息。
- 自适应 Nightfall 界面、浅色/深色主题、俄语/英语/简体中文、键盘、触摸和返回操作。适配 Telegram 客户端安全区域，无 SDK 仍可作为普通网页使用。

## 自动更新与来源

打开、手动刷新、返回应用以及应用可见期间约每五分钟，通过公开 GitHub API 分别检查三个项目的稳定版本。关闭后不轮询，不使用凭据。发布历史在内存中缓存 15 分钟，也可手动刷新。API 不可用时明确显示内存中最后确认的结果或带日期的快照，不将其声称为最新版本。

OpenWrt 的主要指南链接（README、APK、备份、展示）会检查已确认稳定标签与所选语言的文档是否可用。备用版本有明确标记。简要说明已针对 v1.33.7 核实，并不意味着所有后续版本均经过兼容性测试。完整文档按需加载，保留核实过的备用标签和原文链接。历史更新日志指向所选发布的已验证标签。 备用快照已于 2026 年 12 月 31 日针对 OpenWrt v1.33.7、Relay v0.1.3 和 Doctor v0.2.0 核实。

路径和标签受允许列表及校验限制。发布元数据以纯文本显示，不插入 HTML 或发布正文。附件 URL 必须与官方仓库、标签及文件名一致。阅读器仅使用本地 [Marked 17.0.5](assets/MARKED-LICENSE.md) 进行词法分析，由安全令牌构建 DOM；不执行活跃 HTML，不加载任意外部图片，也不会在路由器上执行命令。

## 数据和图片

无需注册、分析服务、广告、付费 API、客户端令牌或应用服务器。仅在本地存储主题及语言设置。Hub 不读取 Telegram 身份或个人资料。外部链接及反馈仅由用户操作触发；小程序启动时加载 Telegram 官方 SDK，普通浏览器不需要。

图库来源为使用模拟数据的公开 [OpenWrt v1.33.5 功能展示](https://github.com/Nikolai752/nightfall-openwrt/blob/v1.33.5/docs/SHOWCASE.zh-CN.md) 和 [Relay v0.1.1 截图](https://github.com/Nikolai752/nightfall-relay/tree/v0.1.1/docs/screenshots/stable-0.1.1)。WebP 缩略图随 Hub 提供，并链接至原图。

## 本地运行与测试

静态文件 `index.html` 和 `assets/`。直接打开 HTML 或在项目根目录运行 `python3 -m http.server 8000`。GitHub Pages 提供 `main` 分支根目录中的页面。

允许的深度链接：`projects`、`releases`、`gallery`、`docs`、`support`、`news`、`install`、`update`、`diagnose`、`report`。忽略未知参数。浏览器示例：`?page=gallery`。

```sh
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium webkit
HUB_BROWSER=chromium node tests/hub-smoke.cjs
HUB_BROWSER=webkit node tests/hub-smoke.cjs
```

可使用 `HUB_EXECUTABLE` 指定已安装的浏览器。测试使用本地服务器、模拟 API/SDK 及演示数据，覆盖原有 320 种页面和支持流程组合、额外 96 种目录/阅读器/发布历史/详情组合，以及版本时效、超时、本地化、恶意 Markdown、链接校验、剪贴板拒绝、离线回退和返回操作。SDK 模拟测试不能替代在实体设备上的 Telegram 客户端测试。
