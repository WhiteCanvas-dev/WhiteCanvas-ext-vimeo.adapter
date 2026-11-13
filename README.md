**English** | [日本語](README.ja.md)

# Vimeo Adapter

Recognizes Vimeo links you register as web bookmarks. It works with the core "Web ブックマーク登録" (Web bookmark) extension, which fetches the page title and thumbnail.

## What it does

- Shows the Vimeo icon on bookmarks from `vimeo.com`
- Marks `vimeo.com/<number>` bookmarks as videos

## How to use

Register a Vimeo URL with the Web bookmark button in the icon panel. Nothing else is needed.

## Good to know

- It does not fetch extra details such as the uploader or view count. The title and thumbnail come from the "Web ブックマーク登録" extension.
- It needs the "Web ブックマーク登録" extension. In the Extension panel, it is listed under that extension.
- This extension is not bundled with WhiteCanvas. Install it from Browse in the Extension panel.

## Source

Start with `manifest.json` and `plugins/main.js`.
