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

// --- 3. Persistent Speed Enforcement ---
let lockedSpeed = null;

// Trap Udemy trying to reset the speed on the current video
window.addEventListener('ratechange', function(e) {
    if (lockedSpeed !== null && e.target && e.target.tagName === 'VIDEO') {
        if (e.target.playbackRate !== lockedSpeed) {
            e.target.playbackRate = lockedSpeed;
        }
    }
}, true); // 'true' uses the capture phase to intercept the event immediately

// Trap new videos loading and force the locked speed onto them
window.addEventListener('loadeddata', function(e) {
    if (lockedSpeed !== null && e.target && e.target.tagName === 'VIDEO') {
        e.target.playbackRate = lockedSpeed;
    }
}, true);


// --- 4. Persistent Left-Hand Keybinds ---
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
        case 'z': 
            video.currentTime = Math.max(0, video.currentTime - 4); 
            showToast('⏪ -4s');
            break;
        case 'v': 
            video.currentTime += 4; 
            showToast('⏩ +4s');
            break;
        case 'x': 
            newRate = video.playbackRate === 1.0 ? 1.25 : 1.0;
            lockedSpeed = newRate; 
            video.playbackRate = newRate;
            showToast(`Speed: ${newRate}x`);
            break;
        case 'c': 
            newRate = video.playbackRate === 1.5 ? 2.0 : 1.5;
            lockedSpeed = newRate;
            video.playbackRate = newRate;
            showToast(`Speed: ${newRate}x`);
            break;
        case 's': 
            newRate = Math.max(0.1, video.playbackRate - SPEED_FINE_STEP);
            newRate = Number(newRate.toFixed(2));
            lockedSpeed = newRate;
            video.playbackRate = newRate;
            showToast(`Speed: ${newRate}x`);
            break;
        case 'd': 
            newRate = video.playbackRate + SPEED_FINE_STEP;
            newRate = Number(newRate.toFixed(2));
            lockedSpeed = newRate;
            video.playbackRate = newRate;
            showToast(`Speed: ${newRate}x`);
            break;
        case 'a': 
            newVol = Math.max(0, video.volume - VOLUME_STEP);
            video.volume = newVol;
            showToast(`Volume: ${Math.round(newVol * 100)}%`);
            break;
        case 'q': 
            captureVideoFrame(video);
            break;
        case ' ': 
            if (e.repeat) return; 
            if (video.paused) { 
                if (lockedSpeed !== null) {
                    video.playbackRate = lockedSpeed;
                    setTimeout(() => { video.playbackRate = lockedSpeed; }, 100);
                }
                video.play();
                showToast('Playing');
            } else {
                lockedSpeed = video.playbackRate;
                video.pause();
                showToast('Paused');
            }
            break;
    }
}, true);

// Eat KeyUp Events for Spacebar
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
