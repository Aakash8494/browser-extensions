# Learn Japanese Adventure Audio Looper

Separate Manifest V3 extension for the Learn Japanese Adventure hiragana audio page. It works with the page's individual HTML audio controls.

## Use

1. Load this folder as an unpacked extension in Chrome (`chrome://extensions` → **Developer mode** → **Load unpacked**).
2. Open or refresh `https://www.learn-japanese-adventure.com/learn-to-speak-japanese-online.html`.
3. Click the native audio player for the sound you want. Turn **Loop: On** in the floating panel.
4. Set **Wait(s)** to the pause after each sound ends. The next replay begins only after the selected audio finishes and that delay passes.

The sound plays naturally; selecting another audio or turning looping off does not cut off a sound that is already playing. The delay is remembered for this website.

Keyboard controls: **Space** toggles looping; **Up/Down** changes the wait by 0.5 seconds when focus is outside an input or button.
