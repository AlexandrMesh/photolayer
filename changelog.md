# Changelog

## photolayer / Layers

## 1.0.5

###### 2026-12-23

- [New] Hide or show any overlay without deleting it, then save or share the collage
- [UI] Share, Save, and Layers sit in one compact bottom row
- [i18n] Turkish interface (Auto still follows the device language)
- [Note] JS/UI update; OTA is enough unless a later native bump is required

## 1.0.4

###### 2026-12-04

- [New] Flip a selected overlay left-right (preview and saved PNG)
- [Ads] Yandex Mobile Ads `8.7.0` only; interstitial `R-M-18722257-2` after a successful save (120s cooldown); removed Appodeal
- [Config] `withYandexAdsMaven` (`maven.yandex.net`), `withOptionalHardwareFeatures`, R8 minify + resource shrink
- [Note] Native rebuild required (SDK, plugins, R8). No EAS build in this change.

## 1.0.3

###### 2026-11-07

- [Fix] Play Photo/Video policy: block `READ_MEDIA_IMAGES` / `READ_MEDIA_VIDEO` (+ related storage); system photo picker for pick; write-only gallery save
- [Note] Native EAS rebuild required (manifest permissions)

## 1.0.2

###### 2026-11-07

- [New] Share finished composition + duplicate selected overlay layer
- [Ads] Dual mediation: Yandex Mobile Ads `8.6.0` (RU) + Appodeal `4.3.0` (world); removed obsolete `yandex-mobile-ads@7.16` patch
- [Config] EAS `appVersionSource: remote` + `autoIncrement` on preview/production; Play package check `com.layers_photo_editor`

## 1.0.1

###### 2026-02-13

- [New] Yandex Mobile Ads banner at the bottom with safe area insets (no overlap with system navigation)
- [Config] EAS Build: auto-increment Android versionCode for production
- [Config] patch-package for yandex-mobile-ads (production build fix)

## 1.0.0

###### 2025-11-20

- [New] Initialize application
