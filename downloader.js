const API_BASE_URL = "https://streaming-multimedia-downloader-api.onrender.com";

const urlInput = document.getElementById("urlInput");
const pasteBtn = document.getElementById("pasteBtn");
const clearBtn = document.getElementById("clearBtn");
const fetchBtn = document.getElementById("fetchBtn");
const loadingSection = document.getElementById("loadingSection");
const coldStartNote = document.getElementById("coldStartNote");
const previewCard = document.getElementById("previewCard");

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 3000);
}
window.showToast = showToast;

function isValidUrl(str) {
  try {
    const parsed = new URL(str);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isDirectMediaUrl(url) {
  return /\.(mp4|webm|mp3|wav|jpg|jpeg|png|gif|webp|pdf|zip)(\?.*)?$/i.test(url);
}

function createFallbackThumbDataUrl(label) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#131c31"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#22d3ee" font-family="sans-serif" font-size="24">${label}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

async function analyzeLink(rawUrl) {
  const url = (rawUrl || urlInput.value).trim();
  if (!isValidUrl(url)) {
    showToast("Please enter a valid URL");
    return;
  }

  previewCard.classList.add("hidden");
  loadingSection.classList.remove("hidden");
  coldStartNote.classList.add("hidden");

  const coldTimer = setTimeout(() => coldStartNote.classList.remove("hidden"), 5000);

  try {
    if (API_BASE_URL.includes("your-render-app") && isDirectMediaUrl(url)) {
      const ext = url.split(".").pop().split("?")[0].toLowerCase();
      const isImg = ["jpg", "jpeg", "png", "gif", "webp"].includes(ext);
      renderPreview({
        url,
        title: url.split("/").pop().split("?")[0] || "Direct Media File",
        thumbnail: isImg ? url : createFallbackThumbDataUrl("Media Preview"),
        media_type: isImg ? "photo" : "file",
        formats: [{ label: `Download ${ext.toUpperCase()}`, url, ext }]
      });
      return;
    }

    const res = await fetch(`${API_BASE_URL}/api/extract`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url })
    });

    if (!res.ok) throw new Error("Failed to extract media");
    const data = await res.json();
    renderPreview({ ...data, url });
  } catch {
    showToast("Could not fetch link. Check Render backend URL.");
  } finally {
    clearTimeout(coldTimer);
    loadingSection.classList.add("hidden");
  }
}

function renderPreview(data) {
  document.getElementById("previewTitle").textContent = data.title || "Media Ready";
  document.getElementById("mediaBadge").textContent = (data.media_type || "MEDIA").toUpperCase();
  document.getElementById("previewMeta").textContent = data.url;

  const img = document.getElementById("previewImg");
  img.onerror = () => {
    img.src = createFallbackThumbDataUrl("Media Preview");
  };
  img.src = data.thumbnail || createFallbackThumbDataUrl("Media Preview");

  const container = document.getElementById("formatButtons");
  container.innerHTML = "";

  (data.formats || []).forEach((fmt, idx) => {
    const a = document.createElement("a");
    a.href = fmt.url;
    a.target = "_blank";
    a.rel = "noopener";
    a.download = "";
    a.className = `format-btn ${idx === 0 ? "primary" : ""}`;
    a.textContent = fmt.label;
    a.addEventListener("click", () => window.saveDownloadHistory(data));
    container.appendChild(a);
  });

  previewCard.classList.remove("hidden");
}

pasteBtn.addEventListener("click", async () => {
  try {
    const text = await navigator.clipboard.readText();
    urlInput.value = text;
    clearBtn.classList.toggle("hidden", !text);
  } catch {
    showToast("Clipboard permission denied");
  }
});

clearBtn.addEventListener("click", () => {
  urlInput.value = "";
  clearBtn.classList.add("hidden");
  previewCard.classList.add("hidden");
});

urlInput.addEventListener("input", () => {
  clearBtn.classList.toggle("hidden", !urlInput.value);
});

fetchBtn.addEventListener("click", () => analyzeLink());
window.analyzeLink = analyzeLink;
window.reanalyzeUrl = (encoded) => {
  urlInput.value = decodeURIComponent(encoded);
  clearBtn.classList.remove("hidden");
  analyzeLink();
};
