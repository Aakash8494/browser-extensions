# Udemy Playback Shortcuts (Firefox)

A small Firefox extension for Udemy lesson pages. It adds keyboard controls and copies a screenshot of the video to the clipboard.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play or pause |
| `Z` | Go back 4 seconds |
| `V` | Go forward 4 seconds |
| `X` | Toggle between 1× and 1.25× speed |
| `S` / `D` | Decrease / increase speed by 0.05× |
| `A` | Lower volume by 10% |
| `Q` | Copy the current video frame as a PNG |

Shortcuts are ignored while typing in a text field. Click the video page first if a shortcut does not respond.

## Load it in Firefox

1. Open `about:debugging` in Firefox.
2. Choose **This Firefox**.
3. Choose **Load Temporary Add-on…**.
4. Select `manifest.json` from this folder.
5. Open or refresh a Udemy lesson page.

Temporary add-ons are removed when Firefox closes. For regular use, the extension would need to be packaged and signed for Firefox.

## How it works

- `manifest.json` tells Firefox to run these files only on Udemy pages and grants clipboard-write access.
- `content.js` finds the visible video and applies the keyboard action to it. For `Q`, it draws the displayed video frame to a canvas and writes the PNG to the clipboard.
- `style.css` styles the small confirmation message.

Some protected video streams can block frame capture. In that case, Firefox will show “Could not copy screenshot.”
