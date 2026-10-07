// --- 1. Custom CSS ---
const style = document.createElement('style');
style.textContent = `
    /* Persistent Progress Bar */
    body.show-persistent-progress .html5-video-player.ytp-autohide .ytp-chrome-bottom {
        opacity: 1 !important;
    }

    /* Unhook / Focus Mode */
    body.unhooked-mode #secondary, /* Hides the sidebar (Recommended videos) */
    body.unhooked-mode #comments,  /* Hides the comments */
    body.unhooked-mode #related    /* Fallback for related videos */
    {
        display: none !important;
    }
`;
document.head.appendChild(style);

// --- 2. Helper Functions ---
function toggleTranscript() {
    // Check if the engagement panel for the transcript is open
    const transcriptPanel = document.querySelector('ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-searchable-transcript"]');
    
    if (transcriptPanel && transcriptPanel.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED') {
        // It's open, let's close it
        const closeBtn = transcriptPanel.querySelector('button#close-button, #visibility-button button');
        if (closeBtn) closeBtn.click();
    } else {
        // It's closed, let's open it
        // The "Show transcript" button is usually in the description
        const openBtn = document.querySelector('ytd-video-description-transcript-section-renderer button, button[aria-label="Show transcript"]');
        if (openBtn) openBtn.click();
    }
}


// --- 3. Custom Keybinds ---
document.addEventListener('keydown', function (e) {
    // Guard: Don't trigger if typing in search bar, comments, or any text field
    const activeElement = document.activeElement;
    if (activeElement && (activeElement.tagName.toLowerCase() === 'input' ||
        activeElement.tagName.toLowerCase() === 'textarea' ||
        activeElement.isContentEditable)) {
        return;
    }

    // List of keys we want to override
    const activeKeys = [
        'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
        'z', 'Z', 'x', 'X', 'c', 'C', 'v', 'V',
        'p', 'P', 't', 'T', 'u', 'U', ' ' // Added Spacebar, T, and U
    ];

    if (!activeKeys.includes(e.key)) return;

    // Grab YouTube's internal player API instead of the raw <video> element
    const player = document.getElementById('movie_player');
    if (!player) return;

    // Block YouTube's normal behavior (and prevent spacebar from scrolling down)
    e.preventDefault();
    e.stopPropagation();

    // Configuration settings
    const VOLUME_STEP = 10; 

    // Execute actions based on the key pressed
    switch (e.key) {
        // --- ONE HAND CONTROLS (Left Hand) ---
        case 'z': case 'Z':
            player.seekBy(-4); // Go back 4 seconds
            break;
        case 'x': case 'X':
            player.setPlaybackRate(1.0); // 1x Speed
            break;
        case 'c': case 'C':
            player.setPlaybackRate(1.5); // 1.5x Speed
            break;
        case 'v': case 'V':
            player.setPlaybackRate(2.0); // 2x Speed
            break;
        case ' ': // Space bar
            if (player.getPlayerState() === 1) { // 1 = playing
                player.pauseVideo();
            } else {
                player.playVideo();
            }
            break;

        // --- TOGGLES ---
        case 'u': case 'U':
            // Toggle Unhook Effect (Hides comments and sidebar)
            document.body.classList.toggle('unhooked-mode');
            break;
        case 't': case 'T':
            // Toggle Transcript
            toggleTranscript();
            break;
        case 'p': case 'P':
            // Toggle Persistent Progress Bar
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
