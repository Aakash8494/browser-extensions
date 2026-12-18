const TOAST_ID = 'custom-yt-toast';
const PLAYER_ID = 'movie_player';
const PERSISTENT_CONTROLS_CLASS = 'ytpc-persistent-controls';
const VOLUME_STEP = 10;
const SPEED_STEP = 0.05;
let toastTimer;
const observedVideos = new WeakSet();

const style = document.createElement('style');
style.textContent = `
  body.${PERSISTENT_CONTROLS_CLASS} #${PLAYER_ID}.ytp-autohide .ytp-chrome-bottom:not(.ytp-frosted-glass-opacity-animation),
  body.${PERSISTENT_CONTROLS_CLASS} #${PLAYER_ID}.ytp-autohide .ytp-chrome-bottom .ytp-autohide-fade-transition,
  body.${PERSISTENT_CONTROLS_CLASS} #${PLAYER_ID}.ytp-autohide .ytp-progress-bar-container {
    opacity: 1 !important;
    visibility: visible !important;
  }

  body.unhooked-mode ytd-watch-next-secondary-results-renderer,
  body.unhooked-mode ytd-rich-grid-renderer,
  body.unhooked-mode #comments {
    display: none !important;
  }

  #${TOAST_ID} {
    position: fixed;
    z-index: 999999;
    top: 10%;
    left: 50%;
    transform: translateX(-50%);
    padding: 10px 24px;
    border-radius: 8px;
    background: rgba(0, 0, 0, 0.75);
    color: white;
    font: 18px 'Roboto', sans-serif;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s ease;
    backdrop-filter: blur(4px);
  }
`;
document.head.append(style);

function showToast(message) {
  let toast = document.getElementById(TOAST_ID);
  if (!toast) {
    toast = document.createElement('div');
    toast.id = TOAST_ID;
    document.body.append(toast);
  }

  toast.textContent = message;
  toast.style.opacity = '1';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.style.opacity = '0'; }, 1200);
}

function getPlayer() {
  return document.getElementById(PLAYER_ID);
}

function formatTime(seconds) {
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const remainder = String(total % 60).padStart(2, '0');

  return hours
    ? `${hours}:${String(minutes).padStart(2, '0')}:${remainder}`
    : `${Math.floor(total / 60)}:${remainder}`;
}

function updateDisplayedTime(video) {
  if (!document.body.classList.contains(PERSISTENT_CONTROLS_CLASS)) return;
  if (!video?.isConnected || !Number.isFinite(video.currentTime)) return;

  const timeLabel = getPlayer()?.querySelector('.ytp-time-current');
  if (!timeLabel) return;

  const time = formatTime(video.currentTime);
  if (timeLabel.textContent !== time) timeLabel.textContent = time;
}

function observeVideoTime() {
  const video = getPlayer()?.querySelector('video');
  if (!video) return;

  if (!observedVideos.has(video)) {
    observedVideos.add(video);
    const update = () => updateDisplayedTime(video);
    ['timeupdate', 'seeking', 'seeked', 'loadedmetadata'].forEach((eventName) => {
      video.addEventListener(eventName, update);
    });
  }

  updateDisplayedTime(video);
}

function togglePersistentProgress() {
  const enabled = !document.body.classList.contains(PERSISTENT_CONTROLS_CLASS);
  document.body.classList.toggle(PERSISTENT_CONTROLS_CLASS, enabled);
  if (enabled) observeVideoTime();
  showToast(enabled ? 'Progress controls: always visible' : 'Progress controls: auto-hide');
}

function isTyping() {
  const element = document.activeElement;
  return element instanceof HTMLElement && (
    element.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName)
  );
}

function seek(player, offset) {
  player.seekTo(Math.max(0, player.getCurrentTime() + offset), true);
  showToast(`${offset < 0 ? '⏪' : '⏩'} ${offset > 0 ? '+' : ''}${offset}s`);
}

function setVolume(player, change) {
  const volume = Math.max(0, Math.min(100, player.getVolume() + change));
  player.setVolume(volume);
  if (change > 0 && player.isMuted()) player.unMute();
  showToast(`Volume: ${Math.round(volume)}%`);
}

function setSpeed(player, rate) {
  const speed = Number(rate.toFixed(2));
  player.setPlaybackRate(speed);
  showToast(`Speed: ${speed}x`);
}

function captureVideoFrame(player) {
  try {
    const video = player.querySelector('video');
    if (!video?.videoWidth || !video.videoHeight) throw new Error('Video unavailable');

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    context.drawImage(video, 0, 0);

    const link = document.createElement('a');
    link.download = `YouTube-Capture-${Math.floor(player.getCurrentTime())}s.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Screenshot saved 📸');
  } catch (error) {
    console.warn('Could not capture YouTube video frame:', error);
    showToast('Screenshot unavailable');
  }
}

function toggleTranscript() {
  const panel = document.querySelector(
    'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-searchable-transcript"]'
  );
  const isOpen = panel?.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED';

  if (isOpen) {
    const closeButton = panel.querySelector('button#close-button, #visibility-button button');
    if (closeButton) {
      closeButton.click();
      showToast('Transcript closed');
    }
    return;
  }

  const openButton = document.querySelector(
    'ytd-video-description-transcript-section-renderer button, button[aria-label="Show transcript"]'
  );
  if (openButton) {
    openButton.click();
    showToast('Transcript opened');
  }
}

async function togglePiP(player) {
  const video = player.querySelector('video');
  if (!video) return;

  try {
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture();
    } else if (document.pictureInPictureEnabled) {
      await video.requestPictureInPicture();
    } else {
      showToast('Picture-in-picture unavailable');
    }
  } catch (error) {
    console.warn('Could not toggle picture-in-picture:', error);
    showToast('Picture-in-picture unavailable');
  }
}

const actions = {
  z: (player) => seek(player, -4),
  v: (player) => seek(player, 4),
  // Reserved for possible future use; YouTube already handles arrow seeking.
  // arrowleft: (player) => seek(player, -2.5),
  // arrowright: (player) => seek(player, 2.5),
  a: (player) => setVolume(player, -VOLUME_STEP),
  f: (player) => setVolume(player, VOLUME_STEP),
  // Reserved for possible future use; YouTube already handles arrow volume.
  // arrowdown: (player) => setVolume(player, -VOLUME_STEP),
  // arrowup: (player) => setVolume(player, VOLUME_STEP),
  s: (player) => setSpeed(player, Math.max(0.1, player.getPlaybackRate() - SPEED_STEP)),
  d: (player) => setSpeed(player, player.getPlaybackRate() + SPEED_STEP),
  x: (player) => setSpeed(player, Math.abs(player.getPlaybackRate() - 1) < 0.01 ? 1.25 : 1),
  c: (player) => setSpeed(player, Math.abs(player.getPlaybackRate() - 1.5) < 0.01 ? 2 : 1.5),
  q: captureVideoFrame,
  i: togglePiP,
  t: toggleTranscript,
  // Reserved for possible future use; focus mode is temporarily disabled.
  // u: () => {
  //   const enabled = document.body.classList.toggle('unhooked-mode');
  //   showToast(`Focus mode: ${enabled ? 'on' : 'off'}`);
  // },
  p: togglePersistentProgress,
  ' ': (player, event) => {
    if (event.repeat) return;
    if (player.getPlayerState() === 1) {
      player.pauseVideo();
      showToast('Paused');
    } else {
      player.playVideo();
      showToast('Playing');
    }
  }
};

document.addEventListener('yt-navigate-finish', observeVideoTime);
document.addEventListener('yt-page-data-updated', observeVideoTime);
observeVideoTime();

document.addEventListener('keyup', (event) => {
  if (event.key !== ' ' || isTyping()) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);

document.addEventListener('keydown', (event) => {
  if (isTyping() || event.altKey || event.ctrlKey || event.metaKey) return;

  const action = actions[event.key.toLowerCase()];
  const player = getPlayer();
  if (!action || !player) return;

  event.preventDefault();
  event.stopImmediatePropagation();
  action(player, event);
}, true);
