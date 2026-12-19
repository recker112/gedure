/**
 * Dispara la descarga de un `Blob` o una URL de objeto con el nombre indicado.
 */
export function downloadBlob(blob, filename) {
  const url = blob instanceof Blob ? URL.createObjectURL(blob) : blob;
  if (typeof url !== "string" || !url.startsWith("blob:")) return false;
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
  const url = blob instanceof Blob ? URL.createObjectURL(blob) : blob;
  if (typeof url !== "string" || !url.startsWith("blob:")) return false;
  const opened = window.open(url, "_blank");
  if (!opened) {
    return downloadBlob(url, fallbackFilename);
  }
  opened.opener = null;
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
