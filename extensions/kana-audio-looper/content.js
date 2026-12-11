(() => {
  const INSTANCE_KEY = '__kanaAudioLooper__';
  const UI_ID = 'kana-looper-ui';
  const POLL_INTERVAL_MS = 250;
  const DELAY_STORAGE_KEY = `kana-audio-looper-delay:${location.hostname}`;

  function loadSavedDelay() {
    try {
      const savedDelay = Number.parseFloat(localStorage.getItem(DELAY_STORAGE_KEY));
      return Number.isFinite(savedDelay) && savedDelay >= 0 ? String(savedDelay) : '1';
    } catch {
      return '1';
    }
  }

  // Content scripts can be re-executed in an existing document (for example,
  // during extension reloads). Dispose the old instance before replacing it.
  window[INSTANCE_KEY]?.destroy();
  document.getElementById(UI_ID)?.remove();

  let isPlaying = false;
  let currentAudio = null;
  let currentAudioSource = '';
  let currentPanel = null;
  let repeatTimer = null;
  let pollTimer = null;
  let dragState = null;
  let lastCharacter = '';

  const ui = document.createElement('div');
  ui.id = UI_ID;
  ui.setAttribute('aria-label', 'Kana audio looper');
  Object.assign(ui.style, {
    position: 'fixed', bottom: '24px', right: '24px', zIndex: '2147483647',
    background: '#1e1e2e', color: '#fff', padding: '12px 16px',
    borderRadius: '12px', boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
    fontFamily: 'system-ui, sans-serif', fontSize: '14px', display: 'none',
    alignItems: 'center', gap: '12px', userSelect: 'none', cursor: 'grab'
  });

  ui.innerHTML = `
    <span data-role="character" aria-live="polite" style="font-size:20px;font-weight:bold;min-width:28px;text-align:center;color:#89b4fa">--</span>
    <button type="button" data-role="toggle" aria-pressed="false" title="Play or pause (Space)" style="background:#a6e3a1;color:#111;border:0;border-radius:6px;padding:6px 12px;font-weight:bold;cursor:pointer">Play</button>
    <label style="display:flex;align-items:center;gap:4px;font-size:12px;color:#cdd6f4">
      Delay(s):
      <input data-role="delay" aria-label="Delay between repeats in seconds (use Up and Down arrows to adjust)" title="Up/Down arrows adjust by 0.5 seconds" type="number" step="0.5" min="0" value="${loadSavedDelay()}" style="width:52px;padding:4px;border-radius:4px;border:1px solid #45475a;background:#313244;color:#fff;text-align:center">
    </label>
    <span style="font-size:11px;color:#a6adc8;white-space:nowrap">Space: play/pause · ↑/↓: delay</span>`;
  (document.body || document.documentElement).append(ui);

  const focusStyle = document.createElement('style');
  focusStyle.textContent = `#${UI_ID} button:focus-visible,#${UI_ID} input:focus-visible{outline:2px solid #89b4fa;outline-offset:2px}`;
  (document.head || document.documentElement).append(focusStyle);

  const characterDisplay = ui.querySelector('[data-role="character"]');
  const toggleButton = ui.querySelector('[data-role="toggle"]');
  const delayInput = ui.querySelector('[data-role="delay"]');

  function isTypingTarget(target) {
    return target instanceof HTMLElement && (
      target.isContentEditable ||
      ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)
    );
  }

  function onKeyDown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || isTypingTarget(event.target)) return;
    if (event.code === 'Space' || event.key === ' ') {
      if (ui.style.display === 'none') return;
      event.preventDefault();
      onToggle();
      return;
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      if (ui.style.display === 'none') return;
      event.preventDefault();
      const currentDelay = Math.max(0, Number.parseFloat(delayInput.value) || 0);
      delayInput.value = String(Math.max(0, currentDelay + (event.key === 'ArrowUp' ? 0.5 : -0.5)));
      onDelayChange();
    }
  }

  function getVisibleActivePanel() {
    return [...document.querySelectorAll('.m_tabsbj.js_active')]
      .find((element) => element.isConnected && element.getClientRects().length > 0) || null;
  }

  function getCharacter(panel) {
    return panel?.querySelector('.detail_summary .words')?.textContent?.trim() || '';
  }

  function clearRepeat() {
    if (repeatTimer !== null) clearTimeout(repeatTimer);
    repeatTimer = null;
  }

  function detachAudio() {
    clearRepeat();
    if (!currentAudio) return;
    currentAudio.pause();
  }

  function readDelayMs() {
    const seconds = Number.parseFloat(delayInput.value);
    return Math.max(0, Number.isFinite(seconds) ? seconds : 0) * 1000;
  }

  function scheduleRepeat() {
    clearRepeat();
    if (!isPlaying) return;
    repeatTimer = setTimeout(() => {
      repeatTimer = null;
      if (!isPlaying) return;
      const panel = getVisibleActivePanel();
      if (!panel) {
        setPlaying(false);
        return;
      }
      startFor(panel, true);
    }, readDelayMs());
  }

  function handleAudioEnded() {
    scheduleRepeat();
  }

  function startFor(panel, restart = false) {
    const audio = panel?.querySelector('.detail_summary audio') || null;
    const source = audio ? (audio.currentSrc || audio.src || '') : '';
    if (!audio) return;

    if (audio !== currentAudio || source !== currentAudioSource) {
      if (currentAudio) currentAudio.removeEventListener('ended', handleAudioEnded);
      currentAudio = audio;
      currentAudioSource = source;
      currentAudio.addEventListener('ended', handleAudioEnded);
    }
    currentPanel = panel;
    // Only seek after playback has naturally ended (or when explicitly
    // starting a different character), never during the sound itself.
    if (restart || audio.ended) {
      try { audio.currentTime = 0; } catch { /* Ignore until seekable. */ }
    }
    audio.play().catch(() => {});
  }

  function syncActivePanel() {
    const panel = getVisibleActivePanel();
    const character = getCharacter(panel);

    if (!panel) {
      characterDisplay.textContent = '--';
      ui.style.display = 'none';
      lastCharacter = '';
      return;
    }

    ui.style.display = 'flex';
    characterDisplay.textContent = character || '?';
    lastCharacter = character;
    // Selection changes are applied after the current sound ends, not while
    // it is playing. This prevents polling or tab updates from clipping it.
  }

  function setPlaying(playing) {
    isPlaying = playing;
    toggleButton.textContent = isPlaying ? 'Pause' : 'Play';
    toggleButton.style.background = isPlaying ? '#f38ba8' : '#a6e3a1';
    toggleButton.setAttribute('aria-pressed', String(isPlaying));
    if (!isPlaying) {
      detachAudio();
      return;
    }
    const panel = getVisibleActivePanel();
    startFor(panel);
  }

  function onToggle() {
    setPlaying(!isPlaying);
  }

  function onDelayChange() {
    const delay = Number.parseFloat(delayInput.value);
    if (Number.isFinite(delay) && delay >= 0) {
      try { localStorage.setItem(DELAY_STORAGE_KEY, String(delay)); } catch { /* Keep the current session setting. */ }
    }
    // Apply a changed delay to the next repeat without restarting current playback.
    if (repeatTimer !== null && currentAudio) {
      clearRepeat();
      scheduleRepeat();
    }
  }

  function onPointerDown(event) {
    if (event.button !== 0 || event.target.closest('button, input, label')) return;
    const rect = ui.getBoundingClientRect();
    dragState = { pointerId: event.pointerId, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top };
    ui.setPointerCapture?.(event.pointerId);
    ui.style.cursor = 'grabbing';
  }

  function onPointerMove(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    ui.style.left = `${Math.max(0, event.clientX - dragState.offsetX)}px`;
    ui.style.top = `${Math.max(0, event.clientY - dragState.offsetY)}px`;
    ui.style.right = 'auto';
    ui.style.bottom = 'auto';
  }

  function onPointerUp(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    dragState = null;
    ui.style.cursor = 'grab';
  }

  function destroy() {
    clearInterval(pollTimer);
    pollTimer = null;
    detachAudio();
    currentAudio?.removeEventListener('ended', handleAudioEnded);
    toggleButton.removeEventListener('click', onToggle);
    delayInput.removeEventListener('input', onDelayChange);
    ui.removeEventListener('pointerdown', onPointerDown);
    ui.removeEventListener('pointermove', onPointerMove);
    ui.removeEventListener('pointerup', onPointerUp);
    ui.removeEventListener('pointercancel', onPointerUp);
    document.removeEventListener('keydown', onKeyDown, true);
    ui.remove();
    focusStyle.remove();
    if (window[INSTANCE_KEY]?.destroy === destroy) delete window[INSTANCE_KEY];
  }

  toggleButton.addEventListener('click', onToggle);
  delayInput.addEventListener('input', onDelayChange);
  ui.addEventListener('pointerdown', onPointerDown);
  ui.addEventListener('pointermove', onPointerMove);
  ui.addEventListener('pointerup', onPointerUp);
  ui.addEventListener('pointercancel', onPointerUp);
  document.addEventListener('keydown', onKeyDown, true);

  window[INSTANCE_KEY] = { destroy };
  syncActivePanel();
  pollTimer = setInterval(syncActivePanel, POLL_INTERVAL_MS);
})();
