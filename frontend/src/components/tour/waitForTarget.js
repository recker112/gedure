export const TARGET_TIMEOUT = 4000;
export const NAVIGATION_TIMEOUT = 10000;

const targetSelector = (key) => `[data-tour="${String(key).replace(/["\\]/g, "\\$&")}"]`;

export function findTarget(key, root = document) {
  for (const el of root.querySelectorAll(targetSelector(key))) {
    if (el.getClientRects().length > 0) return el;
  }
  return null;
}

export function waitForTarget(key, { timeout = TARGET_TIMEOUT, signal } = {}) {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve(null);
      return;
    }

    const found = findTarget(key);
    if (found) {
      resolve(found);
      return;
    }

    let timer;
    const done = (el) => {
      observer.disconnect();
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      resolve(el);
    };
    const onAbort = () => done(null);
    const observer = new MutationObserver(() => {
      const el = findTarget(key);
      if (el) done(el);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-tour", "hidden", "style", "class"],
    });
    timer = setTimeout(() => done(null), timeout);
    signal?.addEventListener("abort", onAbort);
  });
}
