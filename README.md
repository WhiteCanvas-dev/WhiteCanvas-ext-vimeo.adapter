**English** | [日本語](README.ja.md)

# Vimeo Adapter

Adds video details to Vimeo links you register as web bookmarks. It works with the core "Web ブックマーク登録" (Web bookmark) extension, which fetches the page title and thumbnail.

## What it does

- Shows the Vimeo icon on bookmarks from `vimeo.com`
- Recognizes these video links and records them as videos:
  - `vimeo.com/<number>` and `vimeo.com/<number>/<hash>` (unlisted)
  - `vimeo.com/channels/<name>/<number>`, `vimeo.com/groups/<name>/videos/<number>`
  - `vimeo.com/album/<number>/video/<number>`, `vimeo.com/showcase/<number>/video/<number>`
  - `player.vimeo.com/video/<number>` (embed links)
- Adds the title, uploader, upload date, and description to its section of the right panel, and the length to the thumbnail. You can search by the title, uploader, and description
- Gives a thumbnail to embed links, whose page has no image
- Uses the video title as the bookmark name, without "on Vimeo" or the channel name that some pages add
- Records the site name, so `site:Vimeo` finds these bookmarks. In the search suggestions, `site:` is under `ext:`
- Adds a "Refresh info" button to its section of the right panel. It fetches the details, the title, and the thumbnail again. "Refresh Metadata" in the right-click menu does the same

## How to use

Register a Vimeo URL with the Web bookmark button in the icon panel. Nothing else is needed.

## Good to know

- The details come from Vimeo's public oEmbed (`vimeo.com/api/oembed.json`). No account or key is needed.
- Vimeo does not make the view count public, so it is not shown.
- When the details cannot be fetched (the video was removed, is private, or does not allow embedding), the right panel says so. The previous details are kept.
- A showcase page (`vimeo.com/showcase/<number>` alone) is a collection, not a video, so it gets only the icon.
- Bookmarks registered with an older version get the details when you use "Refresh info" or "Refresh Metadata".
- It needs the "Web ブックマーク登録" extension. In the Extension panel, it is listed under that extension.
- This extension is not bundled with WhiteCanvas. Install it (or the Web Bookmark Pack) from Browse in the Extension panel.

## Source

Start with `manifest.json` and `plugins/main.js`.
