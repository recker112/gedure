export function measureChrome() {
  const viewportHeight = window.innerHeight;
  const header = document.querySelector(".MuiAppBar-root");
  const nav = document.querySelector('nav[aria-label="Navegación principal"]');
  const navRect = nav?.getBoundingClientRect();
  return {
    viewportHeight,
    appBarBottom: header ? Math.max(0, header.getBoundingClientRect().bottom) : null,
    bottomNavTop: navRect && navRect.height > 0 ? navRect.top : viewportHeight,
  };
}
