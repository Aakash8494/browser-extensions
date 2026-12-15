(() => {
  const INSTANCE_KEY = '__ljaAudioLooper__';
  const UI_ID = 'lja-audio-looper-ui';
  const DELAY_KEY = `lja-audio-looper-delay:${location.hostname}`;

  window[INSTANCE_KEY]?.destroy();
  document.getElementById(UI_ID)?.remove();

  let selectedAudio = null;
  let selectedLabel = '';
  let looping = false;
  let repeatTimer = null;
  let dragging = null;

  function loadDelay() {
    try {
      const saved = Number.parseFloat(localStorage.getItem(DELAY_KEY));
      return Number.isFinite(saved) && saved >= 0 ? String(saved) : '1';
    } catch {
      return '1';
    }
  }

  const ui = document.createElement('section');
  ui.id = UI_ID;
  ui.setAttribute('aria-label', 'Learn Japanese Adventure audio looper');
  Object.assign(ui.style, {
    position: 'fixed', right: '24px', bottom: '24px', zIndex: '2147483647',
    display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px',
    borderRadius: '12px', background: '#1e1e2e', color: '#fff',
    boxShadow: '0 8px 24px rgba(0,0,0,.35)', font: '14px system-ui,sans-serif',
    userSelect: 'none', cursor: 'grab', maxWidth: 'min(560px, calc(100vw - 32px))'
  });
  ui.innerHTML = `
    <span data-role="label" aria-live="polite" style="min-width:48px;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#89b4fa;font-size:17px;font-weight:700">Choose sound</span>
    <button data-role="toggle" type="button" aria-pressed="false" title="Start or stop looping (Space)" style="border:0;border-radius:6px;padding:7px 10px;font-weight:700;cursor:pointer;background:#a6e3a1;color:#111">Loop: Off</button>
    <label style="display:flex;align-items:center;gap:5px;color:#cdd6f4;font-size:12px;white-space:nowrap">Wait(s)
      <input data-role="delay" aria-label="Wait between plays in seconds" title="Up/Down arrows adjust by 0.5 seconds" type="number" min="0" step="0.5" value="${loadDelay()}" style="width:55px;padding:5px;border:1px solid #45475a;border-radius:4px;background:#313244;color:#fff;text-align:center">
    </label>
    <span style="font-size:11px;color:#a6adc8;white-space:nowrap">Click a sound · Space: loop · ↑/↓: wait</span>`;
  (document.body || document.documentElement).append(ui);

  const label = ui.querySelector('[data-role="label"]');
  const toggle = ui.querySelector('[data-role="toggle"]');
  const delay = ui.querySelector('[data-role="delay"]');

  const focusStyle = document.createElement('style');
  focusStyle.textContent = `#${UI_ID} button:focus-visible,#${UI_ID} input:focus-visible{outline:2px solid #89b4fa;outline-offset:2px}`;
  (document.head || document.documentElement).append(focusStyle);

  function describeAudio(audio) {
    const parentText = audio.parentElement?.textContent?.replace(/\s+/g, ' ').trim();
    if (parentText) return parentText;
    const previousText = audio.previousElementSibling?.textContent?.replace(/\s+/g, ' ').trim();
    return previousText || 'Selected sound';
  }

  function selectAudio(audio) {
    if (!(audio instanceof HTMLAudioElement)) return;
    if (audio !== selectedAudio) {
      clearTimeout(repeatTimer);
      repeatTimer = null;
    }
    selectedAudio = audio;
    selectedLabel = describeAudio(audio);
    label.textContent = selectedLabel;
    label.title = selectedLabel;
  }

  function setLooping(enabled) {
    looping = enabled;
    toggle.textContent = looping ? 'Loop: On' : 'Loop: Off';
    toggle.style.background = looping ? '#f38ba8' : '#a6e3a1';
    toggle.setAttribute('aria-pressed', String(looping));
    if (repeatTimer !== null) clearTimeout(repeatTimer);
    repeatTimer = null;

    if (looping && selectedAudio && selectedAudio.paused) {
      if (selectedAudio.ended) selectedAudio.currentTime = 0;
      selectedAudio.play().catch(() => {
        label.textContent = 'Click the sound to start';
      });
    }
  }

  function readDelay() {
    const seconds = Number.parseFloat(delay.value);
    return Math.max(0, Number.isFinite(seconds) ? seconds : 0) * 1000;
  }

  function onEnded(event) {
    const audio = event.target;
    if (audio !== selectedAudio || !looping) return;
    if (repeatTimer !== null) clearTimeout(repeatTimer);
    repeatTimer = setTimeout(() => {
      repeatTimer = null;
      if (!looping || audio !== selectedAudio || !audio.isConnected) return;
      try { audio.currentTime = 0; } catch { /* Wait for the media to become seekable. */ }
      audio.play().catch(() => {
        label.textContent = 'Click the sound to resume';
      });
    }, readDelay());
  }

  function onPointerDown(event) {
    const audio = event.target instanceof HTMLAudioElement
      ? event.target
      : event.composedPath().find((node) => node instanceof HTMLAudioElement);
    if (audio) selectAudio(audio);

    if (!ui.contains(event.target)) return;
    if (event.button !== 0 || event.target.closest?.('button,input,label')) return;
    const rect = ui.getBoundingClientRect();
    dragging = { pointerId: event.pointerId, x: event.clientX - rect.left, y: event.clientY - rect.top };
    ui.setPointerCapture?.(event.pointerId);
    ui.style.cursor = 'grabbing';
  }

  function onPointerMove(event) {
    if (!dragging || event.pointerId !== dragging.pointerId) return;
    ui.style.left = `${Math.max(0, event.clientX - dragging.x)}px`;
    ui.style.top = `${Math.max(0, event.clientY - dragging.y)}px`;
    ui.style.right = 'auto';
    ui.style.bottom = 'auto';
  }

  function onPointerUp(event) {
    if (!dragging || event.pointerId !== dragging.pointerId) return;
    dragging = null;
    ui.style.cursor = 'grab';
  }

  function isTyping(target) {
    return target instanceof HTMLElement && (
      target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)
    );
  }

  function onKeyDown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || isTyping(event.target)) return;
    if (event.code === 'Space' || event.key === ' ') {
      event.preventDefault();
      setLooping(!looping);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const current = Math.max(0, Number.parseFloat(delay.value) || 0);
      delay.value = String(Math.max(0, current + (event.key === 'ArrowUp' ? 0.5 : -0.5)));
      saveDelay();
    }
  }

  function saveDelay() {
    const seconds = Number.parseFloat(delay.value);
    if (!Number.isFinite(seconds) || seconds < 0) return;
    try { localStorage.setItem(DELAY_KEY, String(seconds)); } catch { /* Keep the in-page value. */ }
    if (repeatTimer !== null) {
      clearTimeout(repeatTimer);
      repeatTimer = null;
      onEnded({ target: selectedAudio });
    }
  }

  function onPlay(event) {
    if (event.target instanceof HTMLAudioElement) selectAudio(event.target);
  }

  function destroy() {
    clearTimeout(repeatTimer);
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('play', onPlay, true);
    document.removeEventListener('ended', onEnded, true);
    document.removeEventListener('keydown', onKeyDown, true);
    ui.removeEventListener('pointermove', onPointerMove);
    ui.removeEventListener('pointerup', onPointerUp);
    ui.removeEventListener('pointercancel', onPointerUp);
    toggle.removeEventListener('click', onToggle);
    delay.removeEventListener('input', saveDelay);
    delay.removeEventListener('change', saveDelay);
    ui.remove();
    focusStyle.remove();
    if (window[INSTANCE_KEY]?.destroy === destroy) delete window[INSTANCE_KEY];
  }

  function onToggle() {
    setLooping(!looping);
  }

  toggle.addEventListener('click', onToggle);
  delay.addEventListener('input', saveDelay);
  delay.addEventListener('change', saveDelay);
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('play', onPlay, true);
  document.addEventListener('ended', onEnded, true);
  document.addEventListener('keydown', onKeyDown, true);
  ui.addEventListener('pointermove', onPointerMove);
  ui.addEventListener('pointerup', onPointerUp);
  ui.addEventListener('pointercancel', onPointerUp);

  window[INSTANCE_KEY] = { destroy };
  const firstAudio = document.querySelector('audio');
  if (firstAudio) selectAudio(firstAudio);
})();
