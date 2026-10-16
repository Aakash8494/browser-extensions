// --- 1. Custom CSS to fix Udemy's bad contrast ---
const style = document.createElement('style');
style.textContent = `
    #custom-udemy-transcript {
        position: fixed;
        bottom: 0;
        left: 0;
        width: calc(100vw - 380px); /* Leaves space for Course Content sidebar */
        height: 35vh;
        background: #1c1d1f;
        padding: 20px 40px;
        overflow-y: auto;
        z-index: 999999;
        border-top: 3px solid #a435f0;
        box-sizing: border-box;
        font-size: 16px;
        line-height: 1.8;
    }
    
    /* Strip Udemy's native ugly styling from the clone */
    #custom-udemy-transcript * {
        background-color: transparent !important;
        color: #d1d7dc !important;
        transition: background 0.2s;
    }

    /* Our custom, highly readable highlight */
    #custom-udemy-transcript .my-active-cue,
    #custom-udemy-transcript .my-active-cue * {
        background-color: #a435f0 !important;
        color: #ffffff !important;
        font-weight: 500 !important;
        border-radius: 4px;
    }
`;
document.head.appendChild(style);

let syncObserver = null;

// --- 2. Clone and Sync Logic ---
window.addEventListener('keydown', (e) => {
    if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return; 
    
    if (e.key.toLowerCase() === 't') {
        const existingClone = document.getElementById('custom-udemy-transcript');
        
        // Toggle OFF
        if (existingClone) {
            existingClone.remove();
            if (syncObserver) syncObserver.disconnect();
            return;
        }

        // Toggle ON: Grab the native panel
        const originalTranscript = document.querySelector('[data-purpose="transcript-panel"]');
        if (!originalTranscript) {
            alert("Please click the 'Transcript' tab in the sidebar first so the script can copy it. You can switch back to 'Course content' immediately after pressing T.");
            return;
        }

        // Clone it and inject to bottom of screen
        const clonedTranscript = originalTranscript.cloneNode(true);
        clonedTranscript.id = 'custom-udemy-transcript';
        document.body.appendChild(clonedTranscript);

        // Target the video player area to watch for subtitle changes
        const playerContainer = document.querySelector('[data-purpose="video-player"]') || document.body;
        
        // This observer watches the video player. Whenever the CC text on the video changes, 
        // it finds that exact text in your clone and highlights it.
        syncObserver = new MutationObserver(() => {
            // Grab the current subtitle text floating over the video
            const captionDisplay = document.querySelector('div[class*="captions-display"], div[class*="captions-container"]');
            
            if (captionDisplay) {
                const onScreenText = captionDisplay.innerText.trim();
                
                if (onScreenText.length > 5) {
                    // Take the first 15 characters of the subtitle to search for a match
                    const searchChunk = onScreenText.substring(0, 15);
                    
                    // Search all spans in our clone for this exact chunk of text
                    const cloneSpans = Array.from(clonedTranscript.querySelectorAll('span'));
                    const match = cloneSpans.find(span => span.innerText.includes(searchChunk));

                    if (match && !match.classList.contains('my-active-cue')) {
                        // Remove old highlight
                        clonedTranscript.querySelectorAll('.my-active-cue').forEach(el => el.classList.remove('my-active-cue'));
                        
                        // Add new highlight
                        match.classList.add('my-active-cue');
                        
                        // Auto-scroll the clone so the text is centered
                        match.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                }
            }
        });

        // Start watching the video player for text changes
        syncObserver.observe(playerContainer, { childList: true, subtree: true, characterData: true });
    }
});
