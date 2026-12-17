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
