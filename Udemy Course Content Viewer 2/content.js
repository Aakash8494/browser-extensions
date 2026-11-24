// --- 1. Custom CSS for Centered, One-Liner Compact Box ---
const style = document.createElement('style');
style.textContent = `
    #my-course-content-clone {
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%); /* Perfectly centers the box */
        width: 45vw; 
        max-width: 700px;
        height: 25vh; 
        background: rgba(28, 29, 31, 0.95);
        padding: 10px 16px; 
        overflow-y: auto;
        z-index: 999999;
        border: 1px solid #3e4143;
        border-top: 3px solid #a435f0; 
        border-radius: 6px;
        box-shadow: 0 8px 20px rgba(0,0,0,0.8);
        backdrop-filter: blur(4px);
        box-sizing: border-box;
        font-size: 13px !important; 
        line-height: 1.3 !important;
    }

    /* Force text colors and transparent backgrounds */
    #my-course-content-clone * {
        background-color: transparent !important;
        color: #d1d7dc !important;
    }

    /* STRIP OUT UNWANTED ELEMENTS (Fixed to keep checkboxes visible) */
    #my-course-content-clone [data-purpose="resources-button"], 
    #my-course-content-clone .ud-sr-only {
        display: none !important;
    }

    /* Ensure Udemy's SVG checkmarks keep their fill color */
    #my-course-content-clone svg {
        fill: #d1d7dc !important; 
    }
    #my-course-content-clone input:checked + span svg {
        fill: #a435f0 !important; /* Makes the checked state purple */
    }


    /* Compress layout spacing */
    #my-course-content-clone ul, 
    #my-course-content-clone li,
    #my-course-content-clone div[class*="panel--panel"] {
        margin: 0 !important;
        padding: 2px 0 !important;
        border: none !important;
    }

    /* --- ONE LINER TRICK --- */
    /* Forces the container holding the title and time into a single row */
    #my-course-content-clone div[class*="item-content"] {
        display: flex !important;
        flex-direction: row !important;
        align-items: center !important;
        justify-content: space-between !important;
        width: 100% !important;
    }
    
    #my-course-content-clone div[class*="item-content"] > span {
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
    }

    /* Section headers */
    #my-course-content-clone h3,
    #my-course-content-clone span[class*="section-title"] {
        color: #ffffff !important;
        font-weight: 700 !important;
        font-size: 14px !important;
        margin-top: 10px !important;
        margin-bottom: 6px !important;
        display: block;
        border-bottom: 1px solid #3e4143;
        padding-bottom: 4px;
    }
    
    /* Highlight the active lesson */
    #my-course-content-clone .ud-text-bold {
        color: #a435f0 !important; 
    }
`;
document.head.appendChild(style);


// --- 2. Auto-Refresh Logic ---
let lastUrl = location.href; 

function refreshClone() {
    const existingClone = document.getElementById('my-course-content-clone');
    if (!existingClone) return; // Only refresh if the box is currently open

    const originalContent = document.querySelector('[data-purpose="curriculum-section-container"]');
    if (!originalContent) return;

    // Save scroll position so it doesn't jump to the top on refresh
    const currentScroll = existingClone.scrollTop;

    const newClone = originalContent.cloneNode(true);
    newClone.id = 'my-course-content-clone';
    
    existingClone.replaceWith(newClone);
    newClone.scrollTop = currentScroll;
}

// Watch for URL changes (Udemy is a React App, so the page doesn't fully reload)
setInterval(() => {
    if (location.href !== lastUrl) {
        lastUrl = location.href;
        // Wait 1 second for Udemy's sidebar to update before cloning it
        setTimeout(refreshClone, 1000); 
    }
}, 1000);


// --- 3. Main Toggle Logic ---
window.addEventListener('keydown', (e) => {
    if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') {
        return; 
    }
    
    if (e.key.toLowerCase() === 't') {
        const existingClone = document.getElementById('my-course-content-clone');
        
        if (existingClone) {
            existingClone.remove();
            return;
        }

        const originalContent = document.querySelector('[data-purpose="curriculum-section-container"]');

        if (!originalContent) {
            alert("Make sure the 'Course content' tab is open in the sidebar so the script can copy it!");
            return;
        }

        const clone = originalContent.cloneNode(true);
        clone.id = 'my-course-content-clone';
        document.body.appendChild(clone);
        
        // Auto-scroll the newly opened clone to the active lesson
        setTimeout(() => {
            const activeLesson = clone.querySelector('input:checked, .ud-text-bold');
            if (activeLesson) {
                activeLesson.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 100);
    }
});
