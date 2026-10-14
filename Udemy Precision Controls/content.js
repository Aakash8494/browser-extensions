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

    /* Custom Bottom Transcript */
    #custom-udemy-transcript {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: #1c1d1f;
        color: #d1d7dc;
        z-index: 99998; /* Just below toast */
        overflow-y: auto;
        padding: 24px 40px;
        box-sizing: border-box;
        display: none;
        font-size: 16px;
        line-height: 1.8;
    }
    body.show-custom-transcript #custom-udemy-transcript {
        display: block;
    }
    .custom-cue {
        cursor: pointer;
        padding: 2px 6px;
        border-radius: 4px;
        transition: background 0.2s, color 0.2s;
        display: inline;
    }
    .custom-cue:hover {
        background: #3e4143;
    }
    .custom-cue.active-cue {
        background: #a435f0;
        color: #ffffff;
        font-weight: 500;
        box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    }
    #custom-udemy-transcript h3 {
        margin-top: 0;
        color: #f7f9fa;
        border-bottom: 1px solid #3e4143;
        padding-bottom: 10px;
        margin-bottom: 20px;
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
    if (!target || document.getElementById('custom-udemy-progress-wrapper')) return;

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

// --- 3. Custom HTML5 Transcript Logic ---
function injectTranscriptContainer() {
    // Target the bottom workspace area
    const workspace = document.querySelector('[data-purpose="course-workspace"]') || document.querySelector('.course-content--container');
    if (!workspace) return null;
    
    workspace.style.position = 'relative';

    let container = document.getElementById('custom-udemy-transcript');
    if (!container) {
        container = document.createElement('div');
        container.id = 'custom-udemy-transcript';
        workspace.appendChild(container);
    }
    return container;
}

function toggleCustomTranscript(video) {
    const isShowing = document.body.classList.toggle('show-custom-transcript');
    showToast(isShowing ? 'Transcript: ON' : 'Transcript: OFF');
    
    if (!isShowing) return;

    const container = injectTranscriptContainer();
    if (!container) return showToast('Workspace area not found');

    // Extract HTML5 WebVTT tracks directly
    const tracks = Array.from(video.textTracks);
    let targetTrack = tracks.find(t => t.language.includes('en') || (t.label && t.label.toLowerCase().includes('english'))) || tracks[0];
    
    if (!targetTrack) {
        container.innerHTML = '<h3>No captions available on this video.</h3>';
        return;
    }

    // Force the browser to load the cues silently without displaying native closed captions
    if (targetTrack.mode === 'disabled') targetTrack.mode = 'hidden';

    container.innerHTML = '<h3>Loading Transcript Data...</h3>';

    // Brief timeout to let the browser fetch and parse the WebVTT file
    setTimeout(() => {
        const cues = Array.from(targetTrack.cues || []);
        if (cues.length === 0) {
            container.innerHTML = '<h3>Transcript could not be loaded. Try toggling again in a few seconds.</h3>';
            return;
        }

        container.innerHTML = '<h3>Custom Transcript Overlay</h3>';
        
        cues.forEach((cue) => {
            const span = document.createElement('span');
            span.className = 'custom-cue';
            span.dataset.start = cue.startTime;
            span.dataset.end = cue.endTime;
            // Clean up any internal WebVTT line breaks for a smooth reading flow
            span.textContent = cue.text.replace(/\n/g, ' ') + ' '; 
            
            span.onclick = () => {
                video.currentTime = cue.startTime;
                video.play();
            };
            
            container.appendChild(span);
        });
    }, 250);
}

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

// Real-time progress bar AND active transcript highlighting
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

        // Custom Transcript Highlight & Auto-scroll Update
        if (document.body.classList.contains('show-custom-transcript')) {
            const time = video.currentTime;
            const cues = document.querySelectorAll('.custom-cue');
            
            cues.forEach(cue => {
                const start = parseFloat(cue.dataset.start);
                const end = parseFloat(cue.dataset.end);
                
                if (time >= start && time <= end) {
                    if (!cue.classList.contains('active-cue')) {
                        document.querySelectorAll('.custom-cue.active-cue').forEach(c => c.classList.remove('active-cue'));
                        cue.classList.add('active-cue');
                        
                        // Keep the active text vertically centered in the bottom workspace
                        cue.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                }
            });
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
            toggleCustomTranscript(video);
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
