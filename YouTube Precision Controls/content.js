// --- 1. Toggleable Progress Bar CSS ---
const style = document.createElement('style');
style.textContent = `
    body.show-persistent-progress .html5-video-player.ytp-autohide .ytp-chrome-bottom {
        opacity: 1 !important;
    }
`;
document.head.appendChild(style);

// --- 2. Custom Keybinds ---
document.addEventListener('keydown', function (e) {
    // Guard: Don't trigger if typing in search bar, comments, or any text field
    const activeElement = document.activeElement;
    if (activeElement && (activeElement.tagName.toLowerCase() === 'input' ||
        activeElement.tagName.toLowerCase() === 'textarea' ||
        activeElement.isContentEditable)) {
        return;
    }

    const activeKeys = [
        'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
        'z', 'Z', 'x', 'X', 'c', 'C', 'v', 'V',
        'p', 'P'
    ];

    if (!activeKeys.includes(e.key)) return;

    // Grab YouTube's internal player API instead of the raw <video> element
    const player = document.getElementById('movie_player');
    if (!player) return;

    // Block YouTube's normal behavior for our specific keys
    e.preventDefault();
    e.stopPropagation();

    // Configuration settings
    const SEEK_STEP = 2.5;
    const VOLUME_STEP = 10; // YouTube API uses a 0-100 scale, not 0.0 to 1.0

    // Execute actions based on the key pressed
    switch (e.key) {
        case 'ArrowLeft':
            player.seekBy(-SEEK_STEP);
            break;
        case 'ArrowRight':
            player.seekBy(SEEK_STEP);
            break;
        case 'ArrowUp':
            player.setVolume(Math.min(100, player.getVolume() + VOLUME_STEP));
            break;
        case 'ArrowDown':
            player.setVolume(Math.max(0, player.getVolume() - VOLUME_STEP));
            break;

        // --- Playback Speed Controls ---
        case 'z': case 'Z':
            player.setPlaybackRate(1.0);
            break;
        case 'x': case 'X':
            player.setPlaybackRate(1.25);
            break;
        case 'c': case 'C':
            player.setPlaybackRate(1.5);
            break;
        case 'v': case 'V':
            player.setPlaybackRate(2.0);
            break;

        // --- Toggles ---
        case 'p': case 'P':
            document.body.classList.toggle('show-persistent-progress');
            break;
    }
}, true);
