import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import Popper from "@mui/material/Popper";
import Portal from "@mui/material/Portal";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import FocusTrap from "@mui/material/Unstable_TrapFocus";

import { useIsDesktop } from "../../hooks/theme/useIsDesktop";
import { usePrefersReducedMotion } from "../../hooks/theme/usePrefersReducedMotion";
import TourStepText from "./TourStepText";
import { measureChrome } from "./measureChrome";

const GAP = 16;
const MODIFIERS = [
  { name: "offset", options: { offset: [0, GAP] } },
  { name: "preventOverflow", options: { padding: 8 } },
  { name: "flip", options: { padding: 8 } },
];

const DOCK_TOP_AT = 0.55;
const DOCK_BOTTOM_AT = 0.45;

function dockFor(rect, { bottomNavTop }, current) {
  const ratio = (rect.top + rect.height / 2) / Math.max(1, bottomNavTop);
  if (current === "bottom") return ratio > DOCK_TOP_AT ? "top" : "bottom";
  return ratio < DOCK_BOTTOM_AT ? "bottom" : "top";
}

const sameChrome = (a, b) =>
  a.appBarBottom === b.appBarBottom && a.bottomNavTop === b.bottomNavTop && a.viewportHeight === b.viewportHeight;

const TYPING = "input, textarea, select, [contenteditable]:not([contenteditable='false'])";

export default function TourCard({
  anchorEl,
  rect,
  step,
  stepKey,
  index,
  total,
  busy = false,
  onPrev,
  onNext,
  onDismiss,
}) {
  const titleId = useId();
  const bodyId = useId();
  const popperRef = useRef(null);
  const last = index === total - 1;
  const interactive = Boolean(step.interactive) && !busy;
  const reduceMotion = usePrefersReducedMotion();
  const isDesktop = useIsDesktop();
  const [dock, setDock] = useState("bottom");
  const [chrome, setChrome] = useState(() => ({
    appBarBottom: null,
    bottomNavTop: window.innerHeight,
    viewportHeight: window.innerHeight,
  }));
  const wanted = !isDesktop && anchorEl && rect ? dockFor(rect, chrome, dock) : "bottom";
  if (wanted !== dock) setDock(wanted);

  useEffect(() => {
    popperRef.current?.update();
  }, [rect]);

  useEffect(() => {
    if (isDesktop) return undefined;
    const frame = requestAnimationFrame(() => {
      const next = measureChrome();
      setChrome((prev) => (sameChrome(prev, next) ? prev : next));
    });
    return () => cancelAnimationFrame(frame);
  }, [isDesktop, rect]);

  const onKeyDown = useEffectEvent((event) => {
    if (event.defaultPrevented) return;
    if (event.key === "Escape") {
      event.preventDefault();
      onDismiss();
      return;
    }
    if (busy || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target instanceof Element && event.target.closest(TYPING)) return;

    event.preventDefault();
    if (event.key === "ArrowRight") onNext();
    else if (index > 0) onPrev();
  });

  useEffect(() => {
    const handler = (event) => onKeyDown(event);
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const card = (
    <FocusTrap open disableAutoFocus disableRestoreFocus disableEnforceFocus={interactive}>
      <Paper
        role="dialog"
        aria-modal={!interactive}
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        aria-busy={busy}
        elevation={8}
        tabIndex={-1}
        className={isDesktop ? "gd-tour-in" : "gd-tour-sheet-in"}
        sx={{
          position: "relative",
          overflow: "hidden",
          p: 2,
          outline: "none",
          ...(isDesktop
            ? { width: 360, maxWidth: "calc(100vw - 32px)" }
            : { width: "100%", maxHeight: "50dvh", overflowY: "auto" }),
        }}
      >
        {busy && !reduceMotion && (
          <LinearProgress aria-hidden sx={{ position: "absolute", top: 0, left: 0, right: 0, height: 3 }} />
        )}
        <Typography variant="overline" color="text.secondary" aria-live="polite" component="p">
          Paso {index + 1} de {total}
          {busy && <span> · Buscando…</span>}
        </Typography>
        <TourStepText key={stepKey} titleId={titleId} bodyId={bodyId} title={step.title} body={step.body} />
        <Stack direction="row" spacing={1} sx={{ mt: 2, alignItems: "center" }}>
          <Button size="small" color="inherit" disabled={busy} onClick={onDismiss}>
            Omitir guía
          </Button>
          <Box sx={{ flex: 1 }} />
          {index > 0 && (
            <Button size="small" disabled={busy} onClick={onPrev}>
              Anterior
            </Button>
          )}
          <Button size="small" variant="contained" disabled={busy} onClick={onNext}>
            {last ? "Terminar" : "Siguiente"}
          </Button>
        </Stack>
      </Paper>
    </FocusTrap>
  );

  if (!isDesktop) {
    return (
      <Portal>
        <Box
          data-tour-sheet={dock}
          sx={(theme) => ({
            position: "fixed",
            zIndex: theme.zIndex.tooltip,
            left: `max(${theme.spacing(2)}, env(safe-area-inset-left, 0px))`,
            right: `max(${theme.spacing(2)}, env(safe-area-inset-right, 0px))`,
            ...(dock === "top"
              ? {
                  top:
                    chrome.appBarBottom === null
                      ? `calc(env(safe-area-inset-top, 0px) + ${theme.spacing(2)})`
                      : `calc(${chrome.appBarBottom}px + ${theme.spacing(2)})`,
                }
              : {
                  bottom: `calc(var(--gd-bottom-nav-offset, env(safe-area-inset-bottom, 0px)) + ${theme.spacing(2)})`,
                }),
          })}
        >
          {card}
        </Box>
      </Portal>
    );
  }

  if (!anchorEl) {
    return (
      <Portal>
        <Box
          sx={{
            position: "fixed",
            inset: 0,
            zIndex: (theme) => theme.zIndex.tooltip,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
            "& > *": { pointerEvents: "auto" },
          }}
        >
          {card}
        </Box>
      </Portal>
    );
  }

  return (
    <Popper
      open
      anchorEl={anchorEl}
      placement={step.placement ?? "bottom"}
      modifiers={MODIFIERS}
      popperRef={popperRef}
      sx={{ zIndex: (theme) => theme.zIndex.tooltip }}
    >
      {card}
    </Popper>
  );
}
