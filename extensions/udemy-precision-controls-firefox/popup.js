const byId = id => document.getElementById(id);
let tabId;

function render(state) {
  byId('status').textContent = state.video ? 'Connected to video' : 'Connected to Udemy';
  byId('status').classList.add('ready');
  byId('purchase-section').hidden = !state.purchase?.available;
  byId('purchase').setAttribute('aria-checked', String(!!state.purchase?.hidden));
  byId('video-section').hidden = !state.video;
  byId('overlay-section').hidden = !state.video || !state.overlays;
  byId('fast-preset').hidden = !state.overlays;
  byId('extra-shortcut').hidden = !state.overlays;
  if (state.video) {
    byId('speed').textContent = `${Number(state.video.speed.toFixed(2))}×`;
    byId('play').textContent = state.video.paused ? '▶ Play' : 'Ⅱ Pause';
  }
  for (const id of ['progress', 'tracker']) {
    byId(id).setAttribute('aria-checked', String(!!state.overlays?.[id]));
  }
}

function unavailable() {
  byId('status').textContent = 'Open or refresh a Udemy tab to use these controls.';
  byId('status').classList.remove('ready');
}

function send(action) {
  if (tabId === undefined) return unavailable();
  chrome.tabs.sendMessage(tabId, { type: 'udemy-controls', action }, { frameId: 0 }, response => {
    if (chrome.runtime.lastError || !response?.ok) return unavailable();
    render(response);
  });
}

chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
  tabId = tabs[0]?.id;
  send('state');
});

for (const id of ['purchase', 'progress', 'tracker']) {
  byId(id).addEventListener('click', () => send(id));
}
document.querySelectorAll('[data-action]').forEach(button => {
  button.addEventListener('click', () => send(button.dataset.action));
});
