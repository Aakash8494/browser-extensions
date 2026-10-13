// --- 1. Custom Toast CSS ---
const style = document.createElement('style');
style.textContent = `
    #custom-udemy-toast {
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
        font-family: sans-serif;
        z-index: 999999;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.2s ease-in-out;
        backdrop-filter: blur(4px);
    }
`;

if (document.head) {
    document.head.appendChild(style);
} else {
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(style));
}

// --- 2. Helper Functions ---
function showToast(text) {
    let target = document.body || document.documentElement;
    if (!target) return; 

    let toast = document.getElementById('custom-udemy-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'custom-udemy-toast';
        target.appendChild(toast);
    }
    toast.textContent = text;
    toast.style.opacity = 1;
    
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => { toast.style.opacity = 0; }, 1200);
}

function getActiveVideo() {
    const videos = Array.from(document.querySelectorAll('video'));
    if (videos.length === 0) return null;

    let activeVideo = videos.find(v => v.offsetWidth > 0 && v.offsetHeight > 0);
    if (!activeVideo) {
        activeVideo = videos[videos.length - 1]; 
    }
    return activeVideo;
}

function captureVideoFrame(video) {
    try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
        
        const link = document.createElement('a');
        link.download = `Udemy-Capture-${Math.floor(video.currentTime)}s.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        showToast('Screenshot Saved 📸');
    } catch (e) {
        showToast('Screenshot Failed');
    }
}

// Global variable to lock in our custom speed and prevent Udemy overrides
let lockedSpeed = null;

// --- 3. Persistent Left-Hand Keybinds ---
window.addEventListener('keydown', function (e) {
    const activeElement = document.activeElement;
    if (activeElement && (
        activeElement.tagName.toLowerCase() === 'input' ||
        activeElement.tagName.toLowerCase() === 'textarea' ||
        activeElement.isContentEditable
    )) {
        return;
    }

    const key = e.key.toLowerCase();
    const activeKeys = ['z', 'x', 'c', 'v', 'a', 's', 'd', 'q', ' '];

    if (!activeKeys.includes(key)) return;

    const video = getActiveVideo();
    if (!video) return;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    const VOLUME_STEP = 0.1; 
    const SPEED_FINE_STEP = 0.05; 
    let newRate, newVol;

    switch (key) {
        case 'z': // Seek Back
            video.currentTime = Math.max(0, video.currentTime - 4); 
            showToast('⏪ -4s');
            break;
        case 'v': // Forward Seek 4s
            video.currentTime += 4; 
            showToast('⏩ +4s');
            break;
        case 'x': // Speed Toggle (1.0x / 1.25x)
            newRate = video.playbackRate === 1.0 ? 1.25 : 1.0;
            video.playbackRate = lockedSpeed = newRate;
            showToast(`Speed: ${newRate}x`);
            break;
        case 'c': // Speed Toggle (1.5x / 2.0x)
            newRate = video.playbackRate === 1.5 ? 2.0 : 1.5;
            video.playbackRate = lockedSpeed = newRate;
            showToast(`Speed: ${newRate}x`);
            break;
        case 's': // Fine Tune Speed Down
            newRate = Math.max(0.1, video.playbackRate - SPEED_FINE_STEP);
            newRate = Number(newRate.toFixed(2));
            video.playbackRate = lockedSpeed = newRate;
            showToast(`Speed: ${newRate}x`);
            break;
        case 'd': // Fine Tune Speed Up
            newRate = video.playbackRate + SPEED_FINE_STEP;
            newRate = Number(newRate.toFixed(2));
            video.playbackRate = lockedSpeed = newRate;
            showToast(`Speed: ${newRate}x`);
            break;
        case 'a': // Volume Down
            newVol = Math.max(0, video.volume - VOLUME_STEP);
            video.volume = newVol;
            showToast(`Volume: ${Math.round(newVol * 100)}%`);
            break;
        case 'q': // Screenshot
            captureVideoFrame(video);
            break;
        case ' ': // Play / Pause
            if (e.repeat) return; 
            if (video.paused) { 
                video.play();
                // Re-apply the locked speed instantly, and again 100ms later to beat Udemy's state sync
                if (lockedSpeed !== null) {
                    video.playbackRate = lockedSpeed;
                    setTimeout(() => { video.playbackRate = lockedSpeed; }, 100);
                }
                showToast('Playing');
            } else {
                // Save the current speed before pausing just in case it was changed manually via the UI
                lockedSpeed = video.playbackRate;
                video.pause();
                showToast('Paused');
            }
            break;
    }
}, true);

// Eat KeyUp Events for Spacebar to prevent page scrolling
window.addEventListener('keyup', function (e) {
    const activeElement = document.activeElement;
    if (activeElement && (
        activeElement.tagName.toLowerCase() === 'input' ||
        activeElement.tagName.toLowerCase() === 'textarea' ||
        activeElement.isContentEditable
    )) {
        return;
    }
    
    if (e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
    }
}, true);
