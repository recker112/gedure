import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./scss/main.scss";
import App from "./App";
import { RELOAD_QUERY_PARAM } from "./components/utils/appVersion";
import { announceNewVersion } from "./components/utils/versionNotice";

// Limpia el parámetro temporal añadido por el botón "Recargar" del toast de nueva versión.
const pageUrl = new URL(window.location.href);
if (pageUrl.searchParams.has(RELOAD_QUERY_PARAM)) {
  pageUrl.searchParams.delete(RELOAD_QUERY_PARAM);
  window.history.replaceState(window.history.state, "", pageUrl);
}

// Chunk ausente en una precarga tras un despliegue: avisa sin recargar solo.
window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault();
  announceNewVersion();
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
