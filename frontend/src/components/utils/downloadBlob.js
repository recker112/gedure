/**
 * Dispara la descarga de un `Blob` en el navegador con el nombre indicado.
 */
export function downloadBlob(blob, filename) {
  if (!(blob instanceof Blob)) return false;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return true;
}

/**
 * Abre un `Blob` (p. ej. PDF) en una pestaña nueva; si el navegador bloquea la
 * ventana emergente, recurre a descargarlo con `fallbackFilename`.
 */
export function openBlobInNewTab(blob, fallbackFilename = "documento.pdf") {
  if (!(blob instanceof Blob)) return false;
  const url = URL.createObjectURL(blob);
  const opened = window.open(url, "_blank");
  if (!opened) {
    URL.revokeObjectURL(url);
    return downloadBlob(blob, fallbackFilename);
  }
  opened.opener = null;
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
