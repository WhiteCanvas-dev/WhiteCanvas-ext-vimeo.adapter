**English** | [日本語](README.ja.md)

# Vimeo Adapter

Recognizes Vimeo links you register as web bookmarks. It works with the core "Web ブックマーク登録" (Web bookmark) extension, which fetches the page title and thumbnail.

## What it does

- Shows the Vimeo icon on bookmarks from `vimeo.com`
- Marks `vimeo.com/<number>` bookmarks as videos
- Records the site name, so `site:Vimeo` finds these bookmarks. In the search suggestions, `site:` is under `ext:`
- Adds a "Refresh info" button to its section of the right panel. It fetches the details again (the site name), the title, and the thumbnail. "Refresh Metadata" in the right-click menu does the same

## How to use

Register a Vimeo URL with the Web bookmark button in the icon panel. Nothing else is needed.

## Good to know

- It does not fetch extra details such as the uploader or view count. The title and thumbnail come from the "Web ブックマーク登録" extension.
- Bookmarks registered with an older version that has no site name get it when you use "Refresh info" or "Refresh Metadata". Until then, `site:Vimeo` does not find them.
- It needs the "Web ブックマーク登録" extension. In the Extension panel, it is listed under that extension.
- This extension is not bundled with WhiteCanvas. Install it from Browse in the Extension panel.

## Source

Start with `manifest.json` and `plugins/main.js`.
