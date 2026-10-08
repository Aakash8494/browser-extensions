// --- 1. Custom CSS ---
const style = document.createElement('style');
style.textContent = `
    /* Persistent Progress Bar */
    body.show-persistent-progress .html5-video-player.ytp-autohide .ytp-chrome-bottom {
        opacity: 1 !important;
    }

    /* Unhook / Focus Mode */
    body.unhooked-mode #secondary, 
    body.unhooked-mode #comments,  
    body.unhooked-mode #related    
    {
        display: none !important;
    }
`;
document.head.appendChild(style);

// --- 2. Helper Functions ---
function toggleTranscript() {
    const transcriptPanel = document.querySelector('ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-searchable-transcript"]');
    
    if (transcriptPanel && transcriptPanel.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED') {
        const closeBtn = transcriptPanel.querySelector('button#close-button, #visibility-button button');
        if (closeBtn) closeBtn.click();
    } else {
        const openBtn = document.querySelector('ytd-video-description-transcript-section-renderer button, button[aria-label="Show transcript"]');
        if (openBtn) openBtn.click();
    }
}

// --- 3. Eat KeyUp Events for Spacebar ---
// This stops YouTube from repausing the video when you let go of the spacebar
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

    const activeKeys = [
        'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
        'z', 'Z', 'x', 'X', 'c', 'C', 'v', 'V',
        'p', 'P', 't', 'T', 'u', 'U', ' ' 
    ];

    if (!activeKeys.includes(e.key)) return;

    const player = document.getElementById('movie_player');
    if (!player) return;

    // Block YouTube's normal behavior IMMEDIATELY
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    const VOLUME_STEP = 10; 

    switch (e.key) {
        // --- ONE HAND CONTROLS (Left Hand) ---
        case 'z': case 'Z':
            player.seekBy(-4); 
            break;
        case 'x': case 'X':
            player.setPlaybackRate(1.0); 
            break;
        case 'c': case 'C':
            player.setPlaybackRate(1.5); 
            break;
        case 'v': case 'V':
            player.setPlaybackRate(2.0); 
            break;
        case ' ': 
            if (e.repeat) return; // Prevent rapid toggling if key is held down
            if (player.getPlayerState() === 1) { 
                player.pauseVideo();
            } else {
                player.playVideo();
            }
            break;

        // --- TOGGLES ---
        case 'u': case 'U':
            document.body.classList.toggle('unhooked-mode');
            break;
        case 't': case 'T':
            toggleTranscript();
            break;
        case 'p': case 'P':
            document.body.classList.toggle('show-persistent-progress');
            break;

        // --- ORIGINAL ARROW CONTROLS ---
        case 'ArrowLeft':
            player.seekBy(-2.5);
            break;
        case 'ArrowRight':
            player.seekBy(2.5);
            break;
        case 'ArrowUp':
            player.setVolume(Math.min(100, player.getVolume() + VOLUME_STEP));
            break;
        case 'ArrowDown':
            player.setVolume(Math.max(0, player.getVolume() - VOLUME_STEP));
            break;
    }
}, true);
