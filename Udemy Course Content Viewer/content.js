// --- 1. Custom CSS for our cloned box ---
const style = document.createElement('style');
style.textContent = `
    #my-course-content-clone {
        position: fixed;
        bottom: 15px;
        left: 20px;
        width: 50vw; /* Compact width */
        max-width: 650px;
        height: 35vh; /* Compact height */
        background: rgba(28, 29, 31, 0.95);
        padding: 16px 24px;
        overflow-y: auto;
        z-index: 999999;
        border: 1px solid #3e4143;
        border-top: 3px solid #a435f0; /* Udemy Purple */
        border-radius: 8px;
        box-shadow: 0 8px 16px rgba(0,0,0,0.6);
        backdrop-filter: blur(4px);
        box-sizing: border-box;
    }

    /* Force all text in the clone to be readable and remove ugly backgrounds */
    #my-course-content-clone * {
        background-color: transparent !important;
        color: #d1d7dc !important;
    }

    /* Highlight the section titles so they stand out */
    #my-course-content-clone h3,
    #my-course-content-clone span[class*="section--section-title"] {
        color: #ffffff !important;
        font-weight: bold !important;
        font-size: 15px !important;
    }
    
    /* Make the active lesson pop a bit more */
    #my-course-content-clone .ud-text-bold {
        color: #a435f0 !important; 
    }
`;
document.head.appendChild(style);


// --- 2. Main Logic ---
window.addEventListener('keydown', (e) => {
    // Ignore keypresses if you are typing in Q&A
    if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') {
        return; 
    }
    
    // Press 'C' for Course Content
    if (e.key.toLowerCase() === 'c') {
        const existingClone = document.getElementById('my-course-content-clone');
        
        // If it's already on the screen, remove it (Toggle OFF)
        if (existingClone) {
            existingClone.remove();
            return;
        }

        // Target the exact curriculum container from your screenshot
        const originalContent = document.querySelector('[data-purpose="curriculum-section-container"]');

        if (!originalContent) {
            alert("Make sure the 'Course content' tab is open in the sidebar so the script can copy it!");
            return;
        }

        // Clone the entire HTML structure (sections, lists, titles)
        const clone = originalContent.cloneNode(true);
        clone.id = 'my-course-content-clone';

        // Inject it onto the screen
        document.body.appendChild(clone);
    }
});
