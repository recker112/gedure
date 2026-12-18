function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * `GET /documentos/plantel/escudo` — obtiene la imagen actual del escudo como
 * data URL (string serializable en Redux, con Bearer token y sin fugas de blob URL).
 */
export const getEscudoPlantel = (builder) =>
  builder.query({
    query: () => ({
      url: "/documentos/plantel/escudo",
      method: "GET",
      responseHandler: async (response) => {
        if (!response.ok) return null;
        const contentType = response.headers.get("content-type") ?? "";
        const mime = contentType.startsWith("image/") ? contentType.split(";")[0] : "image/png";
        const buffer = await response.arrayBuffer();
        if (!buffer || buffer.byteLength === 0) return null;
        return `data:${mime};base64,${arrayBufferToBase64(buffer)}`;
      },
    }),
    providesTags: [{ type: "Plantel", id: "ESCUDO" }],
  });
