# Kana Audio Looper

A small Manifest V3 extension that adds a draggable audio player to pages with the kana lesson markup used by the supplied script.

## Features

- Finds the visible `.m_tabsbj.js_active` panel and its `.detail_summary audio` element.
- Shows the current `.detail_summary .words` value.
- Loops the active audio with an adjustable delay.
- Lets each sound play to its natural end, waits the selected delay, then starts the currently active kana again.
- Detects active character changes while playing and switches audio.
- Press **Space** to play or pause; use **Up/Down** arrows to change the repeat delay by 0.5 seconds (when focus is outside a field or button).
- The player button and delay field are keyboard accessible, with visible focus indication.
- Remembers the delay across refreshes separately for each website.
- Keeps one observer, polling timer, and player per page, including after reinjection.

## Load in Chrome or Edge

1. Open `chrome://extensions` (or `edge://extensions`).
2. Turn on **Developer mode**.
3. Choose **Load unpacked** and select this `kana-audio-looper` directory.
4. Open or reload the kana learning page. The player appears when a matching active panel is present.

The extension uses broad HTTP/HTTPS match patterns because the original script did not identify the learning site's domain. Its UI and audio logic only engage when the expected page elements exist.
