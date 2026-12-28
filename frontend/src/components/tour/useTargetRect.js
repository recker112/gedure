import { useEffect, useState } from "react";

const sameRect = (a, b) =>
  a === b || (a && b && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height);

export function useTargetRect(element) {
  const [measured, setMeasured] = useState({ element: null, rect: null });

  useEffect(() => {
    if (!element) return undefined;

    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const { top, left, width, height } = element.getBoundingClientRect();
        const rect = element.isConnected ? { top, left, width, height } : null;
        setMeasured((prev) => (prev.element === element && sameRect(prev.rect, rect) ? prev : { element, rect }));
      });
    };

    measure();
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(element);
    observer?.observe(document.body);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [element]);

  return element && measured.element === element ? measured.rect : null;
}
