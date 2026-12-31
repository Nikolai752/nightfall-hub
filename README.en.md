# Nightfall Hub

[Русский](README.md) · [English](README.en.md) · [简体中文](README.zh-CN.md)

A free hub for Nightfall projects in the browser and Telegram Mini App.

- [Open Nightfall Hub](https://nikolai752.github.io/nightfall-hub/)
- [Official channel](https://t.me/nightfall_openwrt) · [Community](https://t.me/nightfall_openwrt_community)
- [OpenWrt](https://github.com/Nikolai752/nightfall-openwrt) · [Relay](https://github.com/Nikolai752/nightfall-relay) · [Doctor](https://github.com/Nikolai752/nightfall-doctor)

## Features

- Home: stable versions for all three projects, fresh official releases, news and quick actions. Older Telegram announcements remain archived.
- Release center: up to three pages of ten releases per project, stable-release details with date, files, sizes, official links and changelog. TAR/APK/IPK, signature and checksum files are distinguished by file type; their presence does not mean Hub verified the downloaded file. Installation is manual and must follow the guide.
- 29 checked guides for OpenWrt, Relay and Doctor, including changelogs, installation and updates, FAQ, backup, APK, monitoring, seasons, diagnostics and WDS. The in-app reader has a table of contents, scrollable tables, copying, internal links, images and the GitHub original. Full text is loaded only on demand for the verified tag; missing translations are labeled, unavailable documents fall back to a checked version or a short local reference.
- Gallery with 12 public demonstration images, filters, enlargement and original sources; no private router data.
- Support wizard: router model, OpenWrt version, install type, symptom, read-only diagnostics and report preview. Optional fields and memory-only drafts. Common IP/MAC addresses, tokens, passwords and emails are masked on a best-effort basis; manually review names, SSIDs, paths and personal data before sending.
- Responsive Nightfall design, light/dark theme, RU/EN/Simplified Chinese, keyboard, touch and Back navigation. Telegram client insets are respected; the site works without the SDK.

## Automatic updates and sources

The public GitHub API checks stable releases independently on open, manual refresh, return to the app and roughly every five minutes while visible. A closed app does not poll. Release history has a 15-minute in-memory cache and manual refresh. No credentials. If unavailable, the last confirmed in-memory result or dated snapshot is explicitly marked rather than presented as current.

Primary OpenWrt guide links (README, APK, backup, showcase) are checked for availability at the confirmed stable tag and selected language. Fallback versions are shown explicitly. Quick guidance is verified for v1.33.7; it does not claim compatibility with every subsequent release. The reader loads full documents only on demand; the checked fallback tag and original link remain available. Historical changelogs are tied to the verified tag of the selected release. The fallback snapshot was verified on 31 Dec 2026 against OpenWrt v1.33.7, Relay v0.1.3 and Doctor v0.2.0.

Paths and tags are allowlisted/validated. Release metadata is displayed as text, not HTML; release bodies are not injected. Asset URLs must match the official repository, tag and filename. The reader uses local [Marked 17.0.5](assets/MARKED-LICENSE.md) as a lexer and constructs the DOM from safe tokens; active HTML is never executed, arbitrary external images are not loaded, and commands are never executed on a router.

## Data and imagery

No registration, analytics, ads, paid API, client tokens or application server. Only theme and language settings are stored locally. Hub does not read Telegram identity or profile data. External links and reports require user action. Telegram launches load its official SDK; ordinary browsers do not.

Gallery sources: public synthetic examples from [OpenWrt v1.33.5 showcase](https://github.com/Nikolai752/nightfall-openwrt/blob/v1.33.5/docs/SHOWCASE.en.md) and [Relay v0.1.1 screenshots](https://github.com/Nikolai752/nightfall-relay/tree/v0.1.1/docs/screenshots/stable-0.1.1). Local WebP thumbnails are bundled with Hub and link back to their originals.

## Local run and tests

Static `index.html` and `assets/`. Open HTML with its assets or run `python3 -m http.server 8000` from the root. GitHub Pages serves the root of `main`.

Allowlisted deep links: `projects`, `releases`, `gallery`, `docs`, `support`, `news`, `install`, `update`, `diagnose`, `report`. Unknown values are ignored. Browser example: `?page=gallery`.

```sh
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium webkit
HUB_BROWSER=chromium node tests/hub-smoke.cjs
HUB_BROWSER=webkit node tests/hub-smoke.cjs
```

Use `HUB_EXECUTABLE` for another installed browser. The local server, mocked API/SDK and synthetic data cover the original 320 screen/support cases, 96 additional catalog/reader/release-history/detail cases, freshness, timeouts, localization, malicious Markdown, validated links, denied clipboard, offline fallback and Back. SDK simulation does not replace physical-device testing inside Telegram.
