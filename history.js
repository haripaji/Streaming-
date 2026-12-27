const SUPABASE_URL = "YOUR_SUPABASE_URL";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";

const LOCAL_KEY = "mm_downloader_history";
let supabaseClient = null;

function initSupabase() {
  if (
    window.supabase &&
    SUPABASE_URL.startsWith("https://") &&
    SUPABASE_ANON_KEY !== "YOUR_SUPABASE_ANON_KEY"
  ) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function saveDownloadHistory(entry) {
  const item = {
    url: entry.url,
    title: entry.title || "Untitled Media",
    media_type: entry.media_type || "file",
    thumbnail_url: entry.thumbnail || "",
    created_at: new Date().toISOString()
  };

  if (supabaseClient) {
    await supabaseClient.from("download_history").insert([item]);
  } else {
    const existing = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
    existing.unshift(item);
    localStorage.setItem(LOCAL_KEY, JSON.stringify(existing.slice(0, 20)));
  }
  renderHistory();
}

async function loadHistory() {
  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from("download_history")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(15);
    if (!error && data) return data;
  }
  return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
}

async function renderHistory() {
  const listEl = document.getElementById("historyList");
  const items = await loadHistory();

  if (!items.length) {
    listEl.innerHTML = '<p class="empty-state">No downloads yet.</p>';
    return;
  }

  listEl.innerHTML = items
    .map(
      (item) => `
      <div class="history-item">
        <div class="history-meta">
          <h4>${escapeHtml(item.title)}</h4>
          <span>${escapeHtml((item.media_type || "file").toUpperCase())} • ${new Date(item.created_at).toLocaleString()}</span>
        </div>
        <button type="button" class="btn-inline" onclick="window.reanalyzeUrl('${encodeURIComponent(item.url)}')">
          Open Again
        </button>
      </div>`
    )
    .join("");
}

window.addEventListener("DOMContentLoaded", () => {
  initSupabase();
  renderHistory();

  document.getElementById("clearHistoryBtn").addEventListener("click", () => {
    localStorage.removeItem(LOCAL_KEY);
    renderHistory();
    window.showToast("Local history cleared");
  });
});

window.saveDownloadHistory = saveDownloadHistory;
