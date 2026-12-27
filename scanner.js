let html5QrCode = null;

const scannerModal = document.getElementById("scannerModal");
const scanBtn = document.getElementById("scanBtn");
const closeScannerBtn = document.getElementById("closeScannerBtn");
const qrFileInput = document.getElementById("qrFileInput");

async function stopScanner() {
  if (html5QrCode) {
    try {
      if (html5QrCode.isScanning) await html5QrCode.stop();
      html5QrCode.clear();
    } catch {}
  }
  scannerModal.classList.add("hidden");
}

function onScanSuccess(decodedText) {
  stopScanner();
  const input = document.getElementById("urlInput");
  input.value = decodedText;
  document.getElementById("clearBtn").classList.remove("hidden");
  window.showToast("Code scanned!");
  window.analyzeLink(decodedText);
}

scanBtn.addEventListener("click", async () => {
  scannerModal.classList.remove("hidden");
  html5QrCode = new Html5Qrcode("qrReader");
  try {
    await html5QrCode.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 240, height: 240 } },
      onScanSuccess,
      () => {}
    );
  } catch {
    window.showToast("Camera unavailable — try uploading an image");
  }
});

qrFileInput.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (!html5QrCode) html5QrCode = new Html5Qrcode("qrReader");
  try {
    if (html5QrCode.isScanning) await html5QrCode.stop();
    const result = await html5QrCode.scanFile(file, true);
    onScanSuccess(result);
  } catch {
    window.showToast("No QR or Barcode found in image");
  }
  qrFileInput.value = "";
});

closeScannerBtn.addEventListener("click", stopScanner);
