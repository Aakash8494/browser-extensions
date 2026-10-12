// --- 1. Custom CSS ---
const style = document.createElement('style');
style.textContent = `
    /* Persistent Progress Bar */
    body.show-persistent-progress .html5-video-player.ytp-autohide .ytp-chrome-bottom {
        opacity: 1 !important;
    }

    /* Unhook / Focus Mode - FIXED to preserve transcript */
    body.unhooked-mode ytd-watch-next-secondary-results-renderer, /* Sidebar recommendations */
    body.unhooked-mode ytd-rich-grid-renderer,                    /* Homepage grid */
    body.unhooked-mode #comments                                  /* Comments section */
    {
        display: none !important;
    }

    /* Custom Toast Notification */
    #custom-yt-toast {
        position: fixed;
        top: 10%;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.75);
        color: white;
        padding: 10px 24px;
        border-radius: 8px;
        font-size: 18px;
        font-weight: 500;
        font-family: 'Roboto', sans-serif;
        z-index: 9999;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.2s ease-in-out;
        backdrop-filter: blur(4px);
    }
`;
document.head.appendChild(style);

// --- 2. Helper Functions ---
function showToast(text) {
    let toast = document.getElementById('custom-yt-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'custom-yt-toast';
        document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.style.opacity = 1;
    
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => { toast.style.opacity = 0; }, 1200);
}

function toggleTranscript() {
    const transcriptPanel = document.querySelector('ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-searchable-transcript"]');
    if (transcriptPanel && transcriptPanel.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED') {
        const closeBtn = transcriptPanel.querySelector('button#close-button, #visibility-button button');
        if (closeBtn) closeBtn.click();
        showToast('Transcript Closed');
    } else {
        const openBtn = document.querySelector('ytd-video-description-transcript-section-renderer button, button[aria-label="Show transcript"]');
        if (openBtn) {
            openBtn.click();
            showToast('Transcript Opened');
        }
    }
}

function captureVideoFrame(player) {
    const video = player.querySelector('video');
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    
    const link = document.createElement('a');
    link.download = `YouTube-Capture-${Math.floor(player.getCurrentTime())}s.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Screenshot Saved 📸');
}

function togglePiP(player) {
    const video = player.querySelector('video');
    if (!video) return;
    if (document.pictureInPictureElement) {
        document.exitPictureInPicture();
    } else if (document.pictureInPictureEnabled) {
        video.requestPictureInPicture();
    }
}

// --- 3. Eat KeyUp Events for Spacebar ---
document.addEventListener('keyup', function (e) {
    const activeElement = document.activeElement;
    if (activeElement && (activeElement.tagName.toLowerCase() === 'input' ||
        activeElement.tagName.toLowerCase() === 'textarea' ||
        activeElement.isContentEditable)) {
        return;
    }
    
    if (e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
    }
}, true);

// --- 4. Custom Keybinds (KeyDown) ---
document.addEventListener('keydown', function (e) {
    const activeElement = document.activeElement;
    if (activeElement && (activeElement.tagName.toLowerCase() === 'input' ||
        activeElement.tagName.toLowerCase() === 'textarea' ||
        activeElement.isContentEditable)) {
        return;
    }

    const key = e.key.toLowerCase();
    const activeKeys = [
        'arrowleft', 'arrowright', 'arrowup', 'arrowdown',
        'z', 'x', 'c', 'v', 'a', 's', 'd', 'q', // Left Hand Cluster
        'p', 't', 'u', 'i', ' '                 // Toggles
    ];

    if (!activeKeys.includes(key)) return;

    const player = document.getElementById('movie_player');
    if (!player) return;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    const VOLUME_STEP = 10; 
    const SPEED_FINE_STEP = 0.05; 
    const currentTime = player.getCurrentTime(); 
    let newRate, newVol;

    switch (key) {
        // --- ONE HAND CONTROLS (Left Hand) ---
        case 'z': // Seek Back
            player.seekTo(Math.max(0, currentTime - 4), true); 
            showToast('⏪ -4s');
            break;
        case 'v': // Forward Seek 4s
            player.seekTo(currentTime + 4, true); 
            showToast('⏩ +4s');
            break;
        case 'x': // Speed Toggle (1.0x / 1.25x)
            newRate = player.getPlaybackRate() === 1.0 ? 1.25 : 1.0;
            player.setPlaybackRate(newRate);
            showToast(`Speed: ${newRate}x`);
            break;
        case 'c': // Speed Toggle (1.5x / 2.0x)
            newRate = player.getPlaybackRate() === 1.5 ? 2.0 : 1.5;
            player.setPlaybackRate(newRate);
            showToast(`Speed: ${newRate}x`);
            break;
        case 's': // Fine Tune Speed Down
            newRate = Math.max(0.1, player.getPlaybackRate() - SPEED_FINE_STEP);
            newRate = Number(newRate.toFixed(2)); // Prevents floating point math errors
            player.setPlaybackRate(newRate);
            showToast(`Speed: ${newRate}x`);
            break;
        case 'd': // Fine Tune Speed Up
            newRate = player.getPlaybackRate() + SPEED_FINE_STEP;
            newRate = Number(newRate.toFixed(2));
            player.setPlaybackRate(newRate);
            showToast(`Speed: ${newRate}x`);
            break;
        case 'a': // Volume Down
            newVol = Math.max(0, player.getVolume() - VOLUME_STEP);
            player.setVolume(newVol);
            showToast(`Volume: ${Math.round(newVol)}%`);
            break;
        case 'q': // Screenshot
            captureVideoFrame(player);
            break;
        case ' ': // Play / Pause
            if (e.repeat) return; 
            if (player.getPlayerState() === 1) { 
                player.pauseVideo();
                showToast('Paused');
            } else {
                player.playVideo();
                showToast('Playing');
            }
            break;

        // --- TOGGLES ---
        case 'u': 
            document.body.classList.toggle('unhooked-mode');
            showToast(document.body.classList.contains('unhooked-mode') ? 'Focus Mode: ON' : 'Focus Mode: OFF');
            break;
        case 't': 
            toggleTranscript();
            break;
        case 'p': 
            document.body.classList.toggle('show-persistent-progress');
            showToast(document.body.classList.contains('show-persistent-progress') ? 'Progress Bar: Persistent' : 'Progress Bar: Auto-hide');
            break;
        case 'i':
            togglePiP(player);
            break;

        // --- ARROW CONTROLS (Preserved for redundancy) ---
        case 'arrowleft':
            player.seekTo(Math.max(0, currentTime - 2.5), true);
            showToast('⏪ -2.5s');
            break;
        case 'arrowright':
            player.seekTo(currentTime + 2.5, true);
            showToast('⏩ +2.5s');
            break;
        case 'arrowup':
            newVol = Math.min(100, player.getVolume() + VOLUME_STEP);
            player.setVolume(newVol);
            if (player.isMuted()) player.unMute();
            showToast(`Volume: ${Math.round(newVol)}%`);
            break;
        case 'arrowdown':
            newVol = Math.max(0, player.getVolume() - VOLUME_STEP);
            player.setVolume(newVol);
            showToast(`Volume: ${Math.round(newVol)}%`);
            break;
    }
}, true);
