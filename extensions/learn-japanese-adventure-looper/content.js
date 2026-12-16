(() => {
  const INSTANCE_KEY = '__ljaAudioLooper__';
  const UI_ID = 'lja-audio-looper-ui';
  const STORAGE_KEY = `lja-audio-looper-state:${location.hostname}`;

  window[INSTANCE_KEY]?.destroy();
  document.getElementById(UI_ID)?.remove();

  let selectedAudio = null;
  let selectedLabel = '';
  let looping = false;
  let repeatTimer = null;
  let dragging = null;
  let audioItems = [];
  let highlightedLabel = null;
  let highlightedAudio = null;

  function loadState() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
    catch { return {}; }
  }
  const savedState = loadState();
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        label: selectedLabel,
        index: audioItems.findIndex((item) => item.audio === selectedAudio),
        looping,
        delay: Number.parseFloat(delay.value) || 0
      }));
    } catch { /* Keep the current session usable when storage is unavailable. */ }
  }
  function loadDelay() {
    const value = Number.parseFloat(savedState.delay);
    return Number.isFinite(value) && value >= 0 ? String(value) : '1';
  }

  const buttonStyle = 'position:relative;border:0;border-radius:6px;padding:7px 10px;font-weight:700;cursor:pointer;background:#313244;color:#fff;font-size:16px;min-width:40px';
  const ui = document.createElement('section');
  ui.id = UI_ID;
  ui.setAttribute('aria-label', 'Learn Japanese Adventure audio controls');
  Object.assign(ui.style, {
    position: 'fixed', right: '24px', bottom: '24px', zIndex: '2147483647',
    display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px',
    borderRadius: '12px', background: '#1e1e2e', color: '#fff',
    boxShadow: '0 8px 24px rgba(0,0,0,.35)', font: '14px system-ui,sans-serif',
    userSelect: 'none', cursor: 'grab', maxWidth: 'min(620px, calc(100vw - 24px))'
  });
  ui.innerHTML = `
    <button data-role="previous" type="button" aria-label="Previous character" data-tip="Previous character · ←" style="${buttonStyle}">—</button>
    <span data-role="label" aria-live="polite" style="min-width:76px;max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#89b4fa;font-size:17px;font-weight:700">Choose sound</span>
    <button data-role="play" type="button" aria-label="Start loop" data-tip="Start or pause the loop · Space / P" style="${buttonStyle};min-width:96px;background:#a6e3a1;color:#111">Start loop</button>
    <button data-role="next" type="button" aria-label="Next character" data-tip="Next character · →" style="${buttonStyle}">—</button>
    <label data-tip="Pause between repeats · ↑ / ↓" style="position:relative;display:flex;align-items:center;gap:5px;color:#cdd6f4;font-size:12px;white-space:nowrap">Wait
      <input data-role="delay" aria-label="Wait between plays in seconds" type="number" min="0" step="0.5" value="${loadDelay()}" style="width:48px;padding:5px;border:1px solid #45475a;border-radius:4px;background:#313244;color:#fff;text-align:center">
    </label>`;
  (document.body || document.documentElement).append(ui);
  const label = ui.querySelector('[data-role="label"]');
  const playButton = ui.querySelector('[data-role="play"]');
  const previousButton = ui.querySelector('[data-role="previous"]');
  const nextButton = ui.querySelector('[data-role="next"]');
  const delay = ui.querySelector('[data-role="delay"]');

  const focusStyle = document.createElement('style');
  focusStyle.textContent = `#${UI_ID} button:focus-visible,#${UI_ID} input:focus-visible{outline:2px solid #89b4fa;outline-offset:2px}#${UI_ID} [data-tip]:hover::after,#${UI_ID} [data-tip]:focus-visible::after{content:attr(data-tip);position:absolute;z-index:1;left:50%;bottom:calc(100% + 9px);transform:translateX(-50%);padding:7px 9px;border-radius:6px;background:#11111b;color:#fff;font:12px system-ui,sans-serif;white-space:nowrap;box-shadow:0 3px 12px #0008;pointer-events:none}#${UI_ID} label[data-tip]:hover::after{left:0;transform:none}.lja-current-kana-label{background:#fff1a8!important;color:#241f0a!important;box-shadow:0 0 0 4px #fff1a8!important;border-radius:5px!important;transition:background .15s ease}.lja-current-kana-audio{outline:4px solid #f9c74f!important;outline-offset:4px!important;border-radius:8px!important;filter:drop-shadow(0 0 8px #f9c74f)!important}`;
  (document.head || document.documentElement).append(focusStyle);

  function describeAudio(audio) {
    let node = audio.previousElementSibling;
    while (node && node.textContent.trim().length < 100) {
      const text = node.textContent.replace(/\s+/g, ' ').trim();
      if (/[ぁ-ゖ]/.test(text) && /[a-z]{1,}/i.test(text)) return text.replace(/^(?:vowel|[a-z]+-line):\s*/i, '');
      node = node.previousElementSibling;
    }
    const parent = audio.parentElement?.textContent?.replace(/\s+/g, ' ').trim() || '';
    const kana = parent.match(/[ぁ-ゖ]+/);
    return kana ? kana[0] : 'Selected sound';
  }
  function findLabelNode(audio) {
    let node = audio.previousElementSibling;
    while (node && node.textContent.trim().length < 100) {
      if (/[ぁ-ゖ]/.test(node.textContent) && /[a-z]{1,}/i.test(node.textContent)) return node;
      node = node.previousElementSibling;
    }
    return null;
  }
  function rebuildAudioItems() {
    audioItems = [...document.querySelectorAll('audio')].map((audio) => ({ audio, label: describeAudio(audio) }))
      .filter((item) => item.label !== 'Selected sound' && /[ぁ-ゖ]/.test(item.label));
  }
  function updateButtons() {
    const playingLoop = Boolean(looping);
    playButton.textContent = playingLoop ? 'Pause loop' : 'Start loop';
    playButton.setAttribute('aria-label', playingLoop ? 'Pause loop' : 'Start loop');
    const index = audioItems.findIndex((item) => item.audio === selectedAudio);
    previousButton.disabled = index <= 0;
    nextButton.disabled = index < 0 || index >= audioItems.length - 1;
    previousButton.textContent = index > 0 ? kanaOf(audioItems[index - 1].label) : '—';
    nextButton.textContent = index >= 0 && index < audioItems.length - 1 ? kanaOf(audioItems[index + 1].label) : '—';
    previousButton.setAttribute('aria-label', index > 0 ? `Previous character ${kanaOf(audioItems[index - 1].label)}` : 'No previous character');
    nextButton.setAttribute('aria-label', index >= 0 && index < audioItems.length - 1 ? `Next character ${kanaOf(audioItems[index + 1].label)}` : 'No next character');
    for (const button of [previousButton, nextButton]) button.style.opacity = button.disabled ? '.45' : '1';
  }
  function kanaOf(text) { return text.match(/[ぁ-ゖ]+/)?.[0] || text; }
  function selectAudio(audio, customLabel) {
    if (!(audio instanceof HTMLAudioElement)) return;
    if (audio !== selectedAudio) { clearTimeout(repeatTimer); repeatTimer = null; }
    highlightedLabel?.classList.remove('lja-current-kana-label');
    highlightedLabel?.removeAttribute('aria-current');
    highlightedAudio?.classList.remove('lja-current-kana-audio');
    selectedAudio = audio;
    selectedLabel = customLabel || audioItems.find((item) => item.audio === audio)?.label || describeAudio(audio);
    highlightedLabel = findLabelNode(audio);
    highlightedAudio = audio;
    highlightedLabel?.classList.add('lja-current-kana-label');
    highlightedAudio.classList.add('lja-current-kana-audio');
    highlightedLabel?.setAttribute('aria-current', 'true');
    label.textContent = selectedLabel;
    label.title = selectedLabel;
    updateButtons();
    saveState();
  }
  function setLooping(enabled) {
    looping = enabled;
    clearTimeout(repeatTimer);
    repeatTimer = null;
    updateButtons();
    saveState();
    if (looping && selectedAudio && selectedAudio.paused) playSelected();
  }
  function readDelay() {
    return Math.max(0, Number.parseFloat(delay.value) || 0) * 1000;
  }
  function playSelected() {
    if (!selectedAudio) return;
    if (selectedAudio.ended) selectedAudio.currentTime = 0;
    selectedAudio.play().catch(() => { label.textContent = `${selectedLabel} · press play`; });
  }
  function stepCharacter(amount) {
    const index = audioItems.findIndex((item) => item.audio === selectedAudio);
    const next = audioItems[index + amount];
    if (!next) return;
    const wasLooping = looping;
    selectedAudio?.pause();
    selectAudio(next.audio, next.label);
    (highlightedLabel || next.audio).scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (wasLooping) playSelected();
    else next.audio.play().catch(() => {});
  }
  function onEnded(event) {
    const audio = event.target;
    if (audio !== selectedAudio || !looping) return;
    clearTimeout(repeatTimer);
    repeatTimer = setTimeout(() => {
      repeatTimer = null;
      if (!looping || audio !== selectedAudio || !audio.isConnected) return;
      try { audio.currentTime = 0; } catch { /* Media may not be seekable yet. */ }
      playSelected();
    }, readDelay());
  }
  function onPointerDown(event) {
    const audio = event.target instanceof HTMLAudioElement ? event.target : event.composedPath().find((node) => node instanceof HTMLAudioElement);
    if (audio) selectAudio(audio);
    if (!ui.contains(event.target) || event.button !== 0 || event.target.closest?.('button,input,label')) return;
    const rect = ui.getBoundingClientRect();
    dragging = { pointerId: event.pointerId, x: event.clientX - rect.left, y: event.clientY - rect.top };
    ui.setPointerCapture?.(event.pointerId);
    ui.style.cursor = 'grabbing';
  }
  function onPointerMove(event) {
    if (!dragging || event.pointerId !== dragging.pointerId) return;
    ui.style.left = `${Math.max(0, event.clientX - dragging.x)}px`;
    ui.style.top = `${Math.max(0, event.clientY - dragging.y)}px`;
    ui.style.right = 'auto'; ui.style.bottom = 'auto';
  }
  function onPointerUp(event) {
    if (!dragging || event.pointerId !== dragging.pointerId) return;
    dragging = null; ui.style.cursor = 'grab';
  }
  function isTyping(target) {
    return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName));
  }
  function onKeyDown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || isTyping(event.target)) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); stepCharacter(-1); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); stepCharacter(1); }
    else if (event.code === 'Space' || event.key.toLowerCase() === 'p') {
      if (event.code === 'Space') event.preventDefault();
      onPlayToggle();
    }
    else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      delay.value = String(Math.max(0, (Number.parseFloat(delay.value) || 0) + (event.key === 'ArrowUp' ? 0.5 : -0.5)));
      saveDelay();
    }
  }
  function saveDelay() {
    const seconds = Number.parseFloat(delay.value);
    if (!Number.isFinite(seconds) || seconds < 0) return;
    saveState();
    if (repeatTimer !== null) { clearTimeout(repeatTimer); repeatTimer = null; onEnded({ target: selectedAudio }); }
  }
  function onPlay(event) {
    if (event.target instanceof HTMLAudioElement) { selectAudio(event.target); updateButtons(); }
  }
  function onPause(event) { if (event.target === selectedAudio) updateButtons(); }
  function destroy() {
    clearTimeout(repeatTimer);
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('play', onPlay, true); document.removeEventListener('pause', onPause, true);
    document.removeEventListener('ended', onEnded, true); document.removeEventListener('keydown', onKeyDown, true);
    ui.removeEventListener('pointermove', onPointerMove); ui.removeEventListener('pointerup', onPointerUp); ui.removeEventListener('pointercancel', onPointerUp);
    playButton.removeEventListener('click', onPlayToggle);
    previousButton.removeEventListener('click', onPrevious); nextButton.removeEventListener('click', onNext);
    delay.removeEventListener('input', saveDelay); delay.removeEventListener('change', saveDelay);
    ui.remove(); focusStyle.remove();
    if (window[INSTANCE_KEY]?.destroy === destroy) delete window[INSTANCE_KEY];
  }
  function onPlayToggle() {
    if (!selectedAudio) return;
    if (looping) { setLooping(false); selectedAudio.pause(); }
    else { setLooping(true); playSelected(); }
  }
  function onPrevious() { stepCharacter(-1); }
  function onNext() { stepCharacter(1); }
  playButton.addEventListener('click', onPlayToggle);
  previousButton.addEventListener('click', onPrevious); nextButton.addEventListener('click', onNext);
  delay.addEventListener('input', saveDelay); delay.addEventListener('change', saveDelay);
  document.addEventListener('pointerdown', onPointerDown, true); document.addEventListener('play', onPlay, true);
  document.addEventListener('pause', onPause, true); document.addEventListener('ended', onEnded, true);
  document.addEventListener('keydown', onKeyDown, true);
  ui.addEventListener('pointermove', onPointerMove); ui.addEventListener('pointerup', onPointerUp); ui.addEventListener('pointercancel', onPointerUp);

  window[INSTANCE_KEY] = { destroy };
  rebuildAudioItems();
  const restored = audioItems[Math.max(0, Number(savedState.index) || 0)];
  const initial = (savedState.label && audioItems.find((item) => item.label === savedState.label)) || restored || audioItems[0];
  if (initial) {
    selectAudio(initial.audio, initial.label);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (selectedAudio === initial.audio && highlightedLabel?.isConnected) {
        highlightedLabel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }));
  }
  looping = Boolean(savedState.looping);
  updateButtons();
  if (looping && selectedAudio) playSelected();
})();
