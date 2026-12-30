# Nightfall Hub

[Русский](README.md) · [English](README.en.md) · [简体中文](README.zh-CN.md)

A free hub for Nightfall projects: releases, installation, updates, gallery, documentation and support.

- [Open Nightfall Hub](https://nikolai752.github.io/nightfall-hub/)
- [Official channel](https://t.me/nightfall_openwrt) · [Community](https://t.me/nightfall_openwrt_community)

## Features

- Responsive Nightfall design with a full-width desktop layout, compact mobile bottom navigation and light/dark themes. Keyboard, touch and Back navigation work across five main sections and news.
- Stable OpenWrt, Relay and Doctor releases are verified independently with the public GitHub API. A dated snapshot appears if verification is unavailable. Guides and archived news remain pinned to the reviewed release.
- The guides describe OpenWrt 25.12 and Nightfall v1.33.5. Fresh installs, TAR and firmware APK installations have separate paths. Compatibility with other versions is not promised; do not install TAR over registered APK packages.
- Diagnostic commands are read-only. Report the installed version if known, not the latest public release. Drafts remain in memory only and are sent manually. If clipboard access is denied, the report can still be selected and copied manually.
- Russian, English and Simplified Chinese interface: the initial language follows the browser; explicit choices are saved locally. FAQ search and verified guide links support all three languages.
- Six public demonstration screenshots: LuCI overview, Resource monitor, device details, mobile interface, seasonal scenes and Snow Workshop. Enlarge images or open originals.
- Theme follows Telegram or the browser until explicitly overridden. The Mini App respects supported safe areas and Back button. The standalone site remains usable without the Telegram SDK.

## Data and imagery

No accounts, analytics, application server or paid AI. Only theme and language preferences are stored locally. The Hub does not read Telegram identity or profile data. External links and reports are opened/sent only through user action. Release checks use GitHub's public API without credentials. Mini App launches additionally load Telegram's official SDK.

Gallery thumbnails are bundled locally; sources are the public, synthetic-data [Nightfall showcase](https://github.com/Nikolai752/nightfall-openwrt/blob/v1.33.5/docs/SHOWCASE.en.md), [seasonal scenes](https://github.com/Nikolai752/nightfall-openwrt/blob/v1.33.5/docs/media/seasons-v1.33.3.jpg) and [Snow Workshop](https://github.com/Nikolai752/nightfall-openwrt/blob/v1.33.5/docs/media/showcase-v1.33.3/snow-workshop-desktop.jpg).

## Local run and tests

Static `index.html` and `assets/`: no build, tokens or application server. Open the HTML with its assets or run `python3 -m http.server 8000` from the project root. GitHub Pages serves the root of `main`.

Telegram deep-link routes are allowlisted: `projects`, `gallery`, `docs`, `support`, `news`, `install`, `update`, `diagnose`, `report`. Unknown values are ignored; standalone browser example: `?page=gallery`. No Telegram initData or credentials are required.

Browser tests mock GitHub and Telegram and need neither a Telegram account nor a router.

```sh
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium webkit
HUB_BROWSER=chromium node tests/hub-smoke.cjs
HUB_BROWSER=webkit node tests/hub-smoke.cjs
```

Set `HUB_EXECUTABLE` for another already installed browser executable. Tests cover six screens and all support flows in both themes across eight viewport sizes in Russian and four sizes in English and Chinese, plus gallery, project navigation, keyboard, clipboard, release fallback, and Telegram SDK behavior. A mock test does not replace testing inside native Telegram.
