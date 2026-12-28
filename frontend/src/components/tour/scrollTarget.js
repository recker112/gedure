import { measureChrome } from "./measureChrome";

const MARGIN = 8;
const FALLBACK_SHEET = 240;

const isPinned = (element) => {
  for (let el = element; el instanceof Element; el = el.parentElement) {
    const { position } = getComputedStyle(el);
    if (position === "fixed" || position === "sticky") return true;
  }
  return false;
};

export function scrollTargetIntoView(element, { isDesktop, reduceMotion }) {
  const behavior = reduceMotion ? "auto" : "smooth";
  if (isDesktop) {
    element.scrollIntoView?.({ block: "center", behavior });
    return;
  }
  if (isPinned(element)) return;

  const sheet = document.querySelector("[data-tour-sheet]");
  const sheetRect = sheet?.getBoundingClientRect();
  const onTop = sheet?.dataset.tourSheet === "top";
  const chrome = measureChrome();
  const zoneTop = (onTop ? sheetRect.bottom : (chrome.appBarBottom ?? 0)) + MARGIN;
  const zoneBottom =
    (onTop ? chrome.bottomNavTop : sheetRect ? sheetRect.top : window.innerHeight - FALLBACK_SHEET) - MARGIN;
  const { top, height } = element.getBoundingClientRect();

  const fits = height <= zoneBottom - zoneTop;
  if (fits && top >= zoneTop && top + height <= zoneBottom) return;
  const delta = fits ? top + height / 2 - (zoneTop + zoneBottom) / 2 : top - zoneTop;
  if (Math.abs(delta) >= 1) window.scrollBy({ top: delta, behavior });
}
