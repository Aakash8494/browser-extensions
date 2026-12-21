// The popup talks to the top-level Udemy tab through this listener.
(() => {
  if (window.top !== window) return;
  const api = globalThis.browser || globalThis.chrome;
  const hasTracker = typeof harvestCurriculum === 'function';
  const video = () => [...document.querySelectorAll('video')].find(v => v.getClientRects().length > 0);
  const state = () => {
    const v = video();
    return {
      purchase: window.udemyPurchasePanel?.getState(),
      video: v ? { paused: v.paused, speed: v.playbackRate, volume: v.volume } : null,
      overlays: hasTracker ? {
        progress: document.body.classList.contains('show-custom-progress'),
        tracker: document.body.classList.contains('show-custom-tracker')
      } : null
    };
  };

  api.runtime.onMessage.addListener((message, _sender, respond) => {
    if (message?.type !== 'udemy-controls') return;
    const v = video();
    const action = message.action;
    try {
      if (action === 'purchase') window.udemyPurchasePanel?.toggle();
      if (hasTracker && (action === 'progress' || action === 'tracker')) {
        document.body.classList.toggle(`show-custom-${action}`);
        if (action === 'tracker') { harvestCurriculum(); updateTrackerUI(); }
      }
      if (v) {
        if (action === 'play') {
          if (v.paused) v.play().catch(() => {});
          else v.pause();
        }
        if (action === 'back' || action === 'forward') {
          v.currentTime = Math.max(0, Math.min(v.duration || Infinity, v.currentTime + (action === 'back' ? -4 : 4)));
        }
        if (action === 'slower' || action === 'faster') {
          v.playbackRate = Math.max(0.25, Math.min(4, Math.round((v.playbackRate + (action === 'slower' ? -0.05 : 0.05)) * 100) / 100));
          if (hasTracker) lockedSpeed = v.playbackRate;
        }
        if (action === 'preset' || (hasTracker && action === 'fastPreset')) {
          v.playbackRate = action === 'preset' ? (v.playbackRate === 1 ? 1.25 : 1) : (v.playbackRate === 1.5 ? 2 : 1.5);
          if (hasTracker) lockedSpeed = v.playbackRate;
        }
        if (action === 'volumeDown' || action === 'volumeUp') {
          v.volume = Math.max(0, Math.min(1, Math.round((v.volume + (action === 'volumeDown' ? -0.1 : 0.1)) * 10) / 10));
        }
        if (action === 'capture') {
          if (typeof captureVideoFrame === 'function') captureVideoFrame(v);
          else if (typeof copyScreenshot === 'function') copyScreenshot(v);
        }
      }
      respond({ ok: true, ...state() });
    } catch (error) {
      respond({ ok: false, error: error.message });
    }
  });
})();
