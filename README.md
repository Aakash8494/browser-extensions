# Browser Extensions

A collection of small browser extensions for Udemy and YouTube. Each project is self-contained and can be loaded directly into a compatible browser; there is currently no shared build system or package installation step.

## Extensions

| Project | Browser | Purpose |
| --- | --- | --- |
| [`udemy-course-content-viewer`](extensions/udemy-course-content-viewer) | Chrome and Chromium browsers | Shows a compact copy of the Udemy course content list. |
| [`udemy-course-content-viewer-2`](extensions/udemy-course-content-viewer-2) | Chrome and Chromium browsers | An independent alternate course content viewer. Kept separate from the first version. |
| [`udemy-layout`](extensions/udemy-layout) | Chrome and Chromium browsers | Expands the Udemy lesson layout and hides selected page chrome. |
| [`udemy-precision-controls`](extensions/udemy-precision-controls) | Chrome and Chromium browsers | Adds keyboard controls and a progress display to Udemy playback. |
| [`udemy-playback-shortcuts-firefox`](extensions/udemy-playback-shortcuts-firefox) | Firefox | Adds Udemy playback shortcuts and video frame capture. |
| [`youtube-precision-controls`](extensions/youtube-precision-controls) | Chrome and Chromium browsers | Adds custom YouTube playback controls. |

## Load an extension locally

1. Open the browser’s extensions page (`chrome://extensions` in Chrome or `about:debugging` in Firefox).
2. Enable developer or debugging mode.
3. Choose **Load unpacked** in Chromium or **Load Temporary Add-on…** in Firefox.
4. Select the corresponding extension directory (the directory containing `manifest.json`).
5. Refresh a matching Udemy or YouTube page.

Firefox temporary add-ons are removed when Firefox closes. See the Firefox project README for details and shortcuts.

## Repository layout

- `extensions/` contains one directory per independently loadable extension.
- `docs/TODO.md` contains repository-level follow-up work.

Each extension directory includes its own manifest and source files. There are no root-level dependencies or build commands at this time.
