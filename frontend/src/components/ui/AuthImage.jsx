/**
 * React
 */
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import BrokenImageOutlinedIcon from "@mui/icons-material/BrokenImageOutlined";

const isDirectUrl = (src) =>
  typeof src === "string" &&
  (src.startsWith("/api/v1/publico/") ||
    src.startsWith("data:") ||
    src.startsWith("blob:") ||
    src.startsWith("http://") ||
    src.startsWith("https://"));

/**
 * Muestra una imagen pública directamente o descarga una imagen privada
 * autorizada con el token Bearer de la sesión (revocando su `objectURL`).
 */
export default function AuthImage({ src, alt = "", sx, loading = "lazy", decoding = "async", fallbackHeight = 140, ...props }) {
  const apiKey = useSelector((state) => state.auth.apiKey);
  const direct = isDirectUrl(src);
  const [state, setState] = useState({ src: "", objectUrl: null, error: false });

  useEffect(() => {
    if (!src || direct) return undefined;

    const controller = new AbortController();
    let activeUrl = null;

    fetch(src, {
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (controller.signal.aborted) return;
        activeUrl = URL.createObjectURL(blob);
        setState({ src, objectUrl: activeUrl, error: false });
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === "AbortError") return;
        setState({ src, objectUrl: null, error: true });
      });

    return () => {
      controller.abort();
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [src, direct, apiKey]);

  if (!src) return null;

  if (direct) {
    return <Box component="img" src={src} alt={alt} loading={loading} decoding={decoding} sx={sx} {...props} />;
  }

  const ready = state.src === src;
  if (!ready) {
    return <Skeleton variant="rectangular" sx={[{ width: "100%", height: fallbackHeight }, ...(Array.isArray(sx) ? sx : [sx])]} />;
  }

  if (state.error || !state.objectUrl) {
    return (
      <Box
        role="img"
        aria-label={alt || "Imagen no disponible"}
        sx={[
          {
            width: "100%",
            height: fallbackHeight,
            display: "grid",
            placeItems: "center",
            bgcolor: "action.hover",
            color: "text.disabled",
          },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
      >
        <BrokenImageOutlinedIcon fontSize="small" />
      </Box>
    );
  }

  return <Box component="img" src={state.objectUrl} alt={alt} loading={loading} decoding={decoding} sx={sx} {...props} />;
}
