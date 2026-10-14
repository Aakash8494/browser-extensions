// --- 1. Custom CSS ---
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
    
    /* Custom Persistent Progress Bar */
    #custom-udemy-progress-wrapper {
        position: fixed;
        bottom: 0;
        left: 0;
        width: 100%;
        height: 6px;
        background: rgba(255, 255, 255, 0.2);
        z-index: 999999;
        display: none; 
        pointer-events: none;
    }
    #custom-udemy-progress-fill {
        height: 100%;
        width: 0%;
        background: #a435f0; 
        transition: width 0.1s linear;
    }
    #custom-udemy-progress-time {
        position: absolute;
        bottom: 12px;
        left: 20px;
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 4px 10px;
        border-radius: 4px;
        font-family: monospace;
        font-size: 16px;
        font-weight: bold;
    }
    body.show-custom-progress #custom-udemy-progress-wrapper {
        display: block;
    }

    /* Custom Lesson Tracker */
    #custom-udemy-lesson-tracker {
        position: fixed;
        bottom: 30px;
        right: 30px;
        background: rgba(28, 29, 31, 0.95);
        color: #d1d7dc;
        padding: 16px 24px;
        border-radius: 8px;
        border: 1px solid #3e4143;
        z-index: 999998;
        font-family: sans-serif;
        font-size: 15px;
        pointer-events: none;
        backdrop-filter: blur(4px);
        display: none;
        box-shadow: 0 4px 12px rgba(0,0,0,0.5);
        max-width: 450px;
        line-height: 1.5;
    }
    body.show-custom-tracker #custom-udemy-lesson-tracker {
        display: block;
    }
    #custom-udemy-lesson-tracker .label {
        color: #a435f0;
        font-weight: 700;
        margin-right: 8px;
        display: inline-block;
        min-width: 65px;
    }
    #custom-udemy-lesson-tracker .lesson-title {
        color: #f7f9fa;
        font-weight: 500;
    }
`;

if (document.head) {
    document.head.appendChild(style);
} else {
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(style));
}

// --- 2. UI Injection & Helpers ---
function initCustomUI() {
    let target = document.body || document.documentElement;
    if (!target || document.getElementById('custom-udemy-toast')) return;

    let toast = document.createElement('div');
    toast.id = 'custom-udemy-toast';
    target.appendChild(toast);

    let progressWrapper = document.createElement('div');
    progressWrapper.id = 'custom-udemy-progress-wrapper';
    progressWrapper.innerHTML = `
        <div id="custom-udemy-progress-time">0:00 / 0:00</div>
        <div id="custom-udemy-progress-fill"></div>
    `;
    target.appendChild(progressWrapper);

    let tracker = document.createElement('div');
    tracker.id = 'custom-udemy-lesson-tracker';
    target.appendChild(tracker);
}

if (document.body) initCustomUI();
else document.addEventListener("DOMContentLoaded", initCustomUI);

function showToast(text) {
    initCustomUI(); 
    let toast = document.getElementById('custom-udemy-toast');
    if (!toast) return;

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

function formatTime(seconds) {
    if (isNaN(seconds)) return "0:00";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m}:${s.toString().padStart(2, '0')}`;
}

// --- 3. Background Lesson Harvester & Tracker UI ---
let cachedCurriculum = [];

function harvestCurriculum() {
    // Scrape all lesson links when the Course Content sidebar is visible
    const links = document.querySelectorAll('a[href*="/learn/lecture/"]');
    if (links.length > 0) {
        let newCurriculum = [];
        links.forEach(a => {
            let title = a.innerText.trim().split('\n')[0]; 
            // Narrow down to the exact title element if possible
            let titleEl = a.querySelector('[data-purpose="item-title"], [class*="item-title"]');
            if (titleEl) {
                title = titleEl.innerText.trim().split('\n')[0];
            }
            if(title) {
                newCurriculum.push({
                    url: a.getAttribute('href').split('?')[0], // Strip query parameters for clean matching
                    title: title
                });
            }
        });
        
        // Cache the list in memory
        if (newCurriculum.length > 0) {
            cachedCurriculum = newCurriculum;
        }
    }
}

function updateTrackerUI() {
    let tracker = document.getElementById('custom-udemy-lesson-tracker');
    if (!tracker) return;

    // Fallback: If cache is empty, grab the current lesson straight from the browser tab title
    let currentTitle = document.title.split('|')[0].trim();
    let nextTitle = "Click 'Course content' tab once to load list";

    // If cache has data, use the URL to accurately map current and upcoming lessons
    if (cachedCurriculum.length > 0) {
        let currentPath = window.location.pathname;
        let currentIndex = cachedCurriculum.findIndex(l => l.url === currentPath || currentPath.includes(l.url));
        
        if (currentIndex !== -1) {
            currentTitle = cachedCurriculum[currentIndex].title;
            if (currentIndex + 1 < cachedCurriculum.length) {
                nextTitle = cachedCurriculum[currentIndex + 1].title;
            } else {
                nextTitle = "End of Course";
            }
        }
    }

    tracker.innerHTML = `
        <div style="margin-bottom: 12px; display: flex;">
            <span class="label">Current:</span> 
            <span class="lesson-title">${currentTitle}</span>
        </div>
        <div style="display: flex;">
            <span class="label">Next:</span> 
            <span class="lesson-title">${nextTitle}</span>
        </div>
    `;
}

// Run the harvester and UI updater every 2 seconds in the background
setInterval(() => {
    harvestCurriculum();
    updateTrackerUI();
}, 2000);


// --- 4. Observers & Event Listeners ---
let lockedSpeed = null;

['loadeddata', 'play', 'playing'].forEach(eventType => {
    window.addEventListener(eventType, function(e) {
        if (lockedSpeed !== null && e.target && e.target.tagName === 'VIDEO') {
            setTimeout(() => {
                if (e.target.playbackRate !== lockedSpeed) {
                    e.target.playbackRate = lockedSpeed;
                }
            }, 150); 
        }
    }, true);
});

window.addEventListener('timeupdate', function(e) {
    if (e.target && e.target.tagName === 'VIDEO') {
        const video = e.target;
        
        // Progress Bar Update
        if (document.body.classList.contains('show-custom-progress')) {
            const fill = document.getElementById('custom-udemy-progress-fill');
            const timeText = document.getElementById('custom-udemy-progress-time');
            if (fill && timeText && video.duration) {
                const percent = (video.currentTime / video.duration) * 100;
                fill.style.width = `${percent}%`;
                timeText.textContent = `${formatTime(video.currentTime)} / ${formatTime(video.duration)}`;
            }
        }
    }
}, true);


// --- 5. Persistent Left-Hand Keybinds ---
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
    const activeKeys = ['z', 'x', 'c', 'v', 'a', 's', 'd', 'q', 'p', 't', ' '];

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
        case 'p': 
            document.body.classList.toggle('show-custom-progress');
            showToast(document.body.classList.contains('show-custom-progress') ? 'Progress: ON' : 'Progress: OFF');
            break;
        case 't': 
            document.body.classList.toggle('show-custom-tracker');
            showToast(document.body.classList.contains('show-custom-tracker') ? 'Lesson Tracker: ON' : 'Lesson Tracker: OFF');
            break;
        case ' ': 
            if (e.repeat) return; 
            if (video.paused) { 
                video.play().then(() => {
                    if (lockedSpeed !== null) {
                        video.playbackRate = lockedSpeed;
                    }
                }).catch(() => {});
                showToast('Playing');
            } else {
                lockedSpeed = video.playbackRate;
                video.pause();
                showToast('Paused');
            }
            break;
    }
}, true);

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
