// Find the visible lesson video. Udemy pages can contain more than one video.
function getVideo() {
  return [...document.querySelectorAll("video")].find(
    (video) => video.getClientRects().length > 0
  );
}

function showMessage(message) {
  let toast = document.getElementById("udemy-shortcuts-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "udemy-shortcuts-toast";
    document.body.append(toast);
  }

  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(showMessage.timer);
  showMessage.timer = setTimeout(() => toast.classList.remove("visible"), 1200);
}

function isTyping() {
  const element = document.activeElement;
  return element && (
    ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName) ||
    element.isContentEditable
  );
}

async function copyScreenshot(video) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);

    const image = await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("No image")), "image/png");
    });

    await navigator.clipboard.write([
      new ClipboardItem({ "image/png": image })
    ]);
    showMessage("Screenshot copied to clipboard");
  } catch (error) {
    showMessage("Could not copy screenshot");
    console.error("Udemy screenshot copy failed:", error);
  }
}

document.addEventListener("keydown", (event) => {
  if (isTyping() || event.altKey || event.ctrlKey || event.metaKey) return;

  const video = getVideo();
  if (!video) return;

  const key = event.key.toLowerCase();
  const actions = {
    z: () => { video.currentTime = Math.max(0, video.currentTime - 4); showMessage("Back 4 seconds"); },
    v: () => { video.currentTime = Math.min(video.duration || Infinity, video.currentTime + 4); showMessage("Forward 4 seconds"); },
    x: () => { video.playbackRate = video.playbackRate === 1 ? 1.25 : 1; showMessage(`Speed ${video.playbackRate}×`); },
    s: () => { video.playbackRate = Math.max(0.25, video.playbackRate - 0.05); showMessage(`Speed ${video.playbackRate.toFixed(2)}×`); },
    d: () => { video.playbackRate = Math.min(4, video.playbackRate + 0.05); showMessage(`Speed ${video.playbackRate.toFixed(2)}×`); },
    a: () => { video.volume = Math.max(0, video.volume - 0.1); showMessage(`Volume ${Math.round(video.volume * 100)}%`); },
    q: () => copyScreenshot(video),
    " ": () => {
      if (video.paused) video.play().catch(() => {});
      else video.pause();
      showMessage(video.paused ? "Paused" : "Playing");
    }
  };

  if (!actions[key]) return;
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();
  actions[key]();
}, true);

// Some video players also react to Space on keyup. Swallow both halves of
// the shortcut so Udemy cannot immediately undo our play/pause action.
document.addEventListener("keyup", (event) => {
  if (event.key !== " " || isTyping()) return;
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();
}, true);
