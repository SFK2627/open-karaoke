export function renderQrCode(element, text, size = 240) {
  if (!element) return;
  element.innerHTML = "";

  if (!window.QRCode) {
    element.textContent = "QR library failed to load.";
    return;
  }

  new window.QRCode(element, {
    text,
    width: Math.max(120, Math.min(512, Number(size) || 240)),
    height: Math.max(120, Math.min(512, Number(size) || 240)),
    colorDark: "#050816",
    colorLight: "#ffffff",
    correctLevel: window.QRCode.CorrectLevel.M
  });
}
