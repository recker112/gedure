import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useLocation, useNavigate, useNavigation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { endTour, goToStep, selectTourActive } from "../../store/reducers/tour/tourSlice";
import { useSaveToursMutation } from "../../modules/comunicacion/api/comunicacionApi";
import { useCanAccess } from "../../hooks/auth/useCanAccess";
import { useIsDesktop } from "../../hooks/theme/useIsDesktop";
import { usePrefersReducedMotion } from "../../hooks/theme/usePrefersReducedMotion";
import { tourByKey } from "../../tours/registry";
import { matchesRoute, resolveSteps } from "../../tours/tourEngine";
import { useTargetRect } from "./useTargetRect";
import TourCard from "./TourCard";
import TourSpotlight from "./TourSpotlight";
import { scrollTargetIntoView } from "./scrollTarget";
import { NAVIGATION_TIMEOUT, waitForTarget } from "./waitForTarget";

export default function TourHost() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const navIdle = useNavigation().state === "idle";
  const can = useCanAccess();
  const isDesktop = useIsDesktop();
  const reduceMotion = usePrefersReducedMotion();
  const active = useSelector(selectTourActive);
  const [saveTours] = useSaveToursMutation();

  const tour = active ? tourByKey(active.key) : undefined;
  const steps = tour ? resolveSteps(tour, { can, isDesktop, sinceVersion: active.since }) : [];
  const index = active?.index ?? 0;
  const step = steps[index];
  const keyOf = (i) => (steps[i] ? `${tour.key}:${i}:${steps[i].target ?? ""}` : "");
  const stepKey = keyOf(index);
  const centered = step?.target === null;
  const onRoute = !step?.route || matchesRoute(pathname, search, step.route);

  const [found, setFound] = useState({ stepKey: "", element: null });
  const [shown, setShown] = useState(null);
  const ready = Boolean(step) && onRoute && (centered || found.stepKey === stepKey);
  const current = step && {
    stepKey,
    tourKey: tour.key,
    step,
    index,
    total: steps.length,
    element: centered ? null : found.element,
  };
  if (ready && shown?.stepKey !== stepKey) setShown(current);
  const display = ready
    ? current
    : shown?.tourKey === tour?.key
      ? shown
      : current && { ...current, element: null };
  const rect = useTargetRect(display?.element ?? null);

  const direction = useRef(1);
  const shownTour = useRef("");
  const missing = useRef(new Set());
  const navigation = useRef(null);

  const finish = (status) => {
    if (status && tour) {
      saveTours([{ key: tour.key, version: tour.version, status }]);
    }
    dispatch(endTour());
  };
  const move = (to, dir) => {
    direction.current = dir;
    dispatch(goToStep(to));
  };
  const goTo = (to, dir) => {
    const key = keyOf(to);
    missing.current.delete(key);
    if (navigation.current?.stepKey === key) navigation.current = null;
    move(to, dir);
  };
  const onNext = () => (index >= steps.length - 1 ? finish("completed") : goTo(index + 1, 1));
  const onPrev = () => index > 0 && goTo(index - 1, -1);
  const onDismiss = () => finish("dismissed");

  const skip = () => {
    if (!missing.current.has(stepKey)) {
      missing.current.add(stepKey);
      if (!step.optional) {
        console.warn(`Guía "${tour.key}": se salta el paso ${index + 1} ("${step.target ?? step.route}"), no aparece.`);
      }
    }
    const to = index + direction.current;
    if (to < 0) move(index + 1, 1);
    else move(to, direction.current);
  };

  const runStep = useEffectEvent((signal) => {
    if (!tour) {
      dispatch(endTour());
      return;
    }
    if (!step) {
      finish(shownTour.current === tour.key ? "completed" : null);
      return;
    }
    if (missing.current.has(stepKey)) {
      skip();
      return;
    }

    const here = pathname + search;
    let nav = navigation.current?.stepKey === stepKey ? navigation.current : null;
    if (nav && (!navIdle || here !== nav.from)) nav.started = true;
    if (!onRoute) {
      if (nav?.started && navIdle) {
        skip();
        return;
      }
      if (!nav) {
        nav = { stepKey, from: here, deadline: Date.now() + NAVIGATION_TIMEOUT, started: false };
        navigation.current = nav;
        navigate(step.route);
      }
      const timer = setTimeout(skip, Math.max(0, nav.deadline - Date.now()));
      signal.addEventListener("abort", () => clearTimeout(timer));
      return;
    }
    if (!navIdle) return;
    if (centered) {
      shownTour.current = tour.key;
      return;
    }

    waitForTarget(step.target, { signal })
      .then((element) => {
        if (signal.aborted) return;
        if (!element) {
          skip();
          return;
        }
        scrollTargetIntoView(element, { isDesktop, reduceMotion });
        shownTour.current = tour.key;
        setFound({ stepKey, element });
      })
      .catch((error) => {
        console.error("La guía se cerró por un error", error);
        dispatch(endTour());
      });
  });

  useEffect(() => {
    const controller = new AbortController();
    runStep(controller.signal);
    return () => controller.abort();
  }, [active?.key, stepKey, onRoute, pathname, search, navIdle]);

  useEffect(() => {
    const previous = document.activeElement;
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);

  if (!display) return null;

  const anchorEl = display.element?.isConnected ? display.element : null;

  return (
    <>
      <TourSpotlight rect={anchorEl ? rect : null} interactive={ready && display.step.interactive} />
      <TourCard
        anchorEl={anchorEl}
        rect={rect}
        step={display.step}
        stepKey={display.stepKey}
        index={display.index}
        total={display.total}
        busy={!ready}
        onPrev={onPrev}
        onNext={onNext}
        onDismiss={onDismiss}
      />
    </>
  );
}
