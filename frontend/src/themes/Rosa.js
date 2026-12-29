// Tema alternativo femenino de Gedure ("Rosa Orquídea").
// Datos puros: lo importa también vite.config.js (fondo inicial de index.html),
// así que nada de MUI ni del navegador.
//
// Todos los `main` cumplen >= 5.8:1 con su `contrastText` y sobre
// `default`/`paper`/`appbar` en ambos modos.

export const Rosa = {
  label: "Rosa Orquídea",
  light: {
    primary: { main: "#A6265C", dark: "#821B47", light: "#FCEAF1", contrastText: "#FFFFFF" },
    secondary: { main: "#7A3E8C", dark: "#5D2D6B", light: "#F5ECFA", contrastText: "#FFFFFF" },
    background: { default: "#FAF7F8", paper: "#F7ECF1", appbar: "#F7ECF1", surface: "#FFFFFF" },
    text: { primary: "#2A1F26", secondary: "#685762" },
    success: { main: "#1B8A54", dark: "#13643D", light: "#EAF6EF" },
    info: { main: "#7A3E8C", dark: "#5D2D6B", light: "#F5ECFA" },
    warning: { main: "#B8750A", dark: "#7D4A04", light: "#FCF2E1" },
    error: { main: "#C41826", dark: "#9E121E", light: "#FCEEEF" },
    toast: { background: "#231920", text: "#FFFFFF" },
    hero: {
      background: "#4A1530",
      overlayTop: "rgba(62, 16, 40, 0.55)",
      overlayBottom: "rgba(62, 16, 40, 0.94)",
      accent: "#F9B8D0",
      cta: "#F48FB1",
      ctaHover: "#F8BBD0",
      ctaText: "#1F0A14",
    },
  },
  dark: {
    primary: { main: "#F48FB1", dark: "#F8BBD0", light: "#361D2A", contrastText: "#141014" },
    secondary: { main: "#CE93D8", dark: "#E1BEE7", light: "#2D1E33", contrastText: "#141014" },
    background: { default: "#141014", paper: "#201820", appbar: "#201820", surface: "#1A141A" },
    text: { primary: "#F8F2F5", secondary: "#B6A6B0" },
    success: { main: "#3DD085", dark: "#82E0AF", light: "#14281E" },
    info: { main: "#CE93D8", dark: "#E1BEE7", light: "#2D1E33" },
    warning: { main: "#F0B95B", dark: "#F7D18E", light: "#2B2214" },
    error: { main: "#F25461", dark: "#FF929B", light: "#2E171A" },
    toast: { background: "#2D212B", text: "#F8F2F5", border: "#423240" },
    hero: {
      background: "#311021",
      overlayTop: "rgba(42, 12, 28, 0.58)",
      overlayBottom: "rgba(42, 12, 28, 0.95)",
      accent: "#F9B8D0",
      cta: "#F48FB1",
      ctaHover: "#F8BBD0",
      ctaText: "#1F0A14",
    },
  },
};
