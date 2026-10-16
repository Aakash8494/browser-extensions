function generateTranscript() {
    // 1. Find the video player and the bottom workspace area
    const video = document.querySelector('video');
    const workspace = document.querySelector('[data-purpose="course-workspace"]');

    if (!video || !workspace) {
        console.log("Could not find video or workspace.");
        return;
    }

    // 2. Create a simple dark box for our text if it doesn't exist yet
    let transcriptBox = document.getElementById('my-simple-transcript');
    if (!transcriptBox) {
        transcriptBox = document.createElement('div');
        transcriptBox.id = 'my-simple-transcript';
        
        // Basic CSS styling for the box
        transcriptBox.style.background = "#1c1d1f";
        transcriptBox.style.color = "#d1d7dc";
        transcriptBox.style.padding = "20px";
        transcriptBox.style.maxHeight = "400px";
        transcriptBox.style.overflowY = "auto";
        transcriptBox.style.fontSize = "16px";
        transcriptBox.style.borderBottom = "1px solid #3e4143";
        
        // Insert the box at the very top of the bottom workspace
        workspace.prepend(transcriptBox); 
    }

    // 3. Grab the internal subtitle track attached directly to the video element
    const track = video.textTracks[0]; 
    if (!track) {
        transcriptBox.innerHTML = "<h3>No captions found on this video.</h3>";
        return;
    }

    // Force the browser to secretly download the text without showing standard closed captions
    track.mode = 'hidden'; 
    transcriptBox.innerHTML = "<h3>Loading text...</h3>";

    // 4. Wait 500 milliseconds for the browser to finish downloading the captions file
    setTimeout(() => {
        const cues = track.cues;
        if (!cues || cues.length === 0) {
            transcriptBox.innerHTML = "<h3>Failed to load text. Ensure CC is available.</h3>";
            return;
        }

        // Loop through all the captions and build standard HTML paragraphs
        let htmlContent = "<h3>Video Transcript</h3>";
        
        for (let i = 0; i < cues.length; i++) {
            // .replace(/\n/g, ' ') just removes weird line breaks so it reads smoothly
            let cleanText = cues[i].text.replace(/\n/g, ' '); 
            htmlContent += `<p style="margin-bottom: 8px;">${cleanText}</p>`;
        }
        
        // Inject the final text into our box
        transcriptBox.innerHTML = htmlContent;

    }, 500);
}

// 5. Listen for the 't' key to trigger the function
window.addEventListener('keydown', (e) => {
    // Ignore keypresses if the user is typing in a Q&A text box
    if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') {
        return; 
    }
    
    if (e.key.toLowerCase() === 't') {
        generateTranscript();
    }
});
