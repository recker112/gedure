// Tema oficial de Gedure × La Candelaria ("Marbete Escolar").
// Datos puros: lo importa también vite.config.js (fondo inicial de index.html),
// así que nada de MUI ni del navegador.
//
// Azul cobalto académico (evolución del azul histórico de Gedure)
// y ámbar cálido de La Candelaria. Todos los `main` cumplen >= 4.5:1 con su
// `contrastText` y sobre `default`/`paper`/`appbar` en ambos modos.

export const Candelaria = {
  label: "La Candelaria",
  light: {
    primary: { main: "#1E44B8", dark: "#16338F", light: "#E8EEFD", contrastText: "#FFFFFF" },
    secondary: { main: "#A66308", dark: "#7D4A04", light: "#FCF2E1", contrastText: "#FFFFFF" },
    background: { default: "#F6F7FA", paper: "#EDF1FC", appbar: "#EDF1FC", surface: "#FFFFFF" },
    text: { primary: "#222632", secondary: "#5A6275" },
    success: { main: "#1B8A54", dark: "#13643D", light: "#EAF6EF" },
    info: { main: "#1E44B8", dark: "#16338F", light: "#E8EEFD" },
    warning: { main: "#B8750A", dark: "#7D4A04", light: "#FCF2E1" },
    error: { main: "#C41826", dark: "#9E121E", light: "#FCEEEF" },
    toast: { background: "#191C24", text: "#FFFFFF" },
    hero: {
      background: "#0F2A52",
      overlayTop: "rgba(10, 30, 62, 0.55)",
      overlayBottom: "rgba(10, 30, 62, 0.94)",
      accent: "#F7CD8C",
      cta: "#D69A12",
      ctaHover: "#E5AB22",
      ctaText: "#111318",
    },
  },
  dark: {
    primary: { main: "#86A5FF", dark: "#B0C4FF", light: "#1D2640", contrastText: "#10131A" },
    secondary: { main: "#F0B95B", dark: "#F7D18E", light: "#2B2214", contrastText: "#10131A" },
    background: { default: "#10131A", paper: "#181E2E", appbar: "#181E2E", surface: "#141926" },
    text: { primary: "#F2F5FA", secondary: "#9EA6B8" },
    success: { main: "#3DD085", dark: "#82E0AF", light: "#14281E" },
    info: { main: "#86A5FF", dark: "#B0C4FF", light: "#1D2640" },
    warning: { main: "#F0B95B", dark: "#F7D18E", light: "#2B2214" },
    error: { main: "#F25461", dark: "#FF929B", light: "#2E171A" },
    toast: { background: "#252B3B", text: "#F2F5FA", border: "#353D52" },
    hero: {
      background: "#0B1933",
      overlayTop: "rgba(10, 30, 62, 0.55)",
      overlayBottom: "rgba(10, 30, 62, 0.94)",
      accent: "#F7CD8C",
      cta: "#D69A12",
      ctaHover: "#E5AB22",
      ctaText: "#111318",
    },
  },
};
