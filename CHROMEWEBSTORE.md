# Chrome Web Store Listing — CyberTab

> Last Updated: 2026-12-30

## Store Listing

**Extension Name** [REQUIRED]
CyberTab

**Short Description** [REQUIRED]
可自由拖拽布局的暗黑毛玻璃浏览器新标签页，内置时钟、多引擎搜索、科技资讯与本地 JSON/YAML 导入导出。

**Detailed Description** [REQUIRED]
CyberTab replaces your browser's new tab page with a clean, customizable dark workspace designed for clarity and speed.

Key features:
Freeform responsive grid layout: right-click empty canvas space and enter Edit Mode to drag, resize, group, collapse, and rearrange cards without overlaps.
Collapsible group containers: organize related widgets into named groups that can be expanded or folded into a single bar.
Multi-timezone clock: six digital, analog, flip, and terminal themes, optional seconds, date readout, and a daily progress indicator.
Custom URL shortcut icons: add direct links to any site with automatic logo detection, smart first-character fallback, customizable icon colors, shapes, and themes.
Per-widget appearance controls: adjust transparency (0%–100%), glass blur, borders, and accent colors independently for each card, separate from global canvas settings.
Multi-engine command search: switch between Google, Bing, DuckDuckGo, GitHub, Baidu, Perplexity, or your own custom search engine, use / to focus, Tab to cycle engines, or type a domain directly.
Weather and traditional calendar: save one manual city or opt into browser geolocation, choose three weather layouts, and browse lunar dates, traditional festivals, solar terms, supported statutory holidays, adjusted workdays, and an offline almanac reference.
News and hot lists: switch among Hacker News, DEV.to, GitHub trending repositories, spaceflight news, Baidu, Weibo, and Zhihu with manual refresh. Chinese hot lists use the third-party DailyHotApi public instance on a best-effort basis.
Customizable wallpapers: choose preset dark gradients, solid colors, image URLs, Bing Daily Wallpaper, or upload your own local image stored privately on your device.
Full local data control: export and import your entire layout and settings as human-readable YAML or JSON files at any time.

How to use:
1. Open a new tab to view your CyberTab workspace.
2. Right-click empty canvas space to add widgets, create groups, enter Edit Mode, toggle Clean Screen, or switch language.
3. Choose Settings from the right-click menu to open the side drawer and customize theme, wallpaper, layout, workspace bar, or export/import backups.

Privacy & permissions:
All settings, layouts, and uploaded wallpapers stay strictly on your local device. CyberTab does not include analytics, ads, tracking scripts, or remote accounts.

Support / feedback:
Please report issues or feature requests through the project repository.

**Category** [REQUIRED]
Productivity

**Single Purpose** [REQUIRED]
Provides a customizable local new tab dashboard with clock, multi-engine search, weather, traditional calendar, news feeds, and layout backup tools.

**Primary Language** [REQUIRED]
Chinese (Simplified)

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `public/icons/icon-128.png` |
| Toolbar Icon 48 | 48×48 PNG | ✅ Ready | `public/icons/icon-48.png` |
| Toolbar Icon 16 | 16×16 PNG | ✅ Ready | `public/icons/icon-16.png` |
| Screenshot 1 [REQUIRED] | 1280×800 or 640×400 | ⬜ Not created | |
| Screenshot 2 [RECOMMENDED] | 1280×800 or 640×400 | ⬜ Not created | |
| Small Promo Tile [RECOMMENDED] | 440×280 | ⬜ Not created | |
| Marquee Promo Tile | 1400×560 | ⬜ Not created | |

### Screenshot Notes
- Screenshot 1: Default display mode showing the dark glassmorphism clock, multi-engine search bar, tech news feed, and collapsed/expanded timezone group over a subtle cyber grid.
- Screenshot 2: Edit mode active with widget controls, Settings Drawer open on the JSON/YAML backup tab.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `storage` | permissions | Stores the user's new tab layout, widget settings, wallpaper preferences, and theme options locally on the device so changes persist reliably across browser restarts. |
| `https://www.bing.com/*` | host_permissions | Fetches the daily Bing wallpaper metadata and image URL only when the user enables the optional "Bing Daily Wallpaper" mode. |
| `geolocation` | optional_permissions | Requests the current device location only after the user explicitly selects automatic weather location. The permission is not requested for existing manual-city configurations. |
| `https://api.open-meteo.com/*` | host_permissions | Retrieves current conditions and forecasts for the saved coordinates from Open-Meteo. |
| `https://geocoding-api.open-meteo.com/*` | host_permissions | Converts a manually entered city name into selectable coordinates using Open-Meteo geocoding. |
| `https://api-hot.imsyy.top/*` | host_permissions | Retrieves Baidu, Weibo, or Zhihu hot-list entries from the fixed public DailyHotApi instance when one of those sources is selected. |

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No

CyberTab stores all preferences, layouts, saved weather coordinates, and uploaded wallpaper images locally on the user's device. External network requests occur only when the user views live news or weather feeds, searches for a city, selects Bing Daily Wallpaper, enters a remote wallpaper URL, or submits a search query. Weather requests send the selected coordinates to Open-Meteo; city searches send the entered query to Open-Meteo geocoding; Chinese hot lists contact the public DailyHotApi instance. These providers may process standard request metadata such as IP addresses under their own policies.

Device geolocation is requested only after an explicit user action. If permission is denied or positioning fails, the last valid saved weather location remains unchanged. Lunar dates, traditional festivals, solar terms, almanac entries, and bundled holiday calculations run locally without calendar network requests. Annual statutory holiday coverage depends on the bundled `chinese-days` data; unsupported years are shown as unavailable rather than inferred from weekends. Public hot-list availability and response limits depend on DailyHotApi and are best-effort.

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]
<!-- Host publicly before Chrome Web Store submission -->

## Distribution

**Visibility**: Public
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED]
<!-- Add publisher name before submission -->

**Contact Email** [REQUIRED]
<!-- Add public contact email before submission -->

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.2.0 | 2026-12-25 | Switched to clean adjustable frosted-glass themes (Dark Frost / Light Frost / Crystal Clear) with global blur control; added strict Chinese/English localization switch; added Launchpad-style draggable icon grid powered by @dnd-kit and Radix context menus. | Draft |
| 1.1.0 | 2026-12-24 | Added custom URL shortcut widget with automatic logo resolution and colored first-character fallback; separated Canvas Settings from Widget Settings; added per-widget opacity/blur/border/accent controls and multiple visual themes across clock, search, news, and shortcut widgets. | Draft |
| 1.0.0 | 2026-12-24 | Initial release with plugin widget registry, responsive grid canvas, collapsible groups, clock/search/news widgets, IndexedDB local wallpapers, and JSON/YAML import/export. | Draft |

## Review Notes

### Known Issues / Limitations
- None identified during initial build. All bundled fonts and scripts run locally in compliance with Manifest V3 CSP.

### Rejection History
- None.
