import { useEffect } from "react";
import { useLocation, useNavigate, useNavigation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { selectSeenTours, selectTourActive, startTour } from "../../store/reducers/tour/tourSlice";
import { useCanAccess } from "../auth/useCanAccess";
import { useSessionUser } from "../auth/useSessionUser";
import { useIsDesktop } from "../theme/useIsDesktop";
import { tourByKey, tourList } from "../../tours/registry";
import { pickAutoTour, seenOlderVersion } from "../../tours/tourEngine";

export const AUTO_TOUR_DELAY_MS = 600;

const OPEN_MODAL = ".MuiModal-root:not(.MuiModal-hidden)";
const launchedPaths = new Set();

let allowAutoToursInTest = false;

/** Solo para tests: habilita o deshabilita el timer automático en `MODE === "test"`. */
export function setAutoToursInTest(enabled) {
  allowAutoToursInTest = Boolean(enabled);
}

/** Solo para tests: limpia las rutas ya disparadas en esta sesión. */
export function resetAutoTours() {
  launchedPaths.clear();
  allowAutoToursInTest = false;
}

/**
 * Disparo automático y por `?tour=<key>` de guías interactivas dentro de `ContainerGedure`.
 */
export function useAutoTours() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const idle = useNavigation().state === "idle";
  const { pathname, search } = useLocation();
  const can = useCanAccess();
  const user = useSessionUser();
  const isDesktop = useIsDesktop();
  const seen = useSelector(selectSeenTours);
  const active = useSelector(selectTourActive);

  useEffect(() => {
    if (!idle || active) return undefined;

    const params = new URLSearchParams(search);
    const requested = params.get("tour");
    if (requested !== null) {
      params.delete("tour");
      const rest = params.toString();
      navigate({ pathname, search: rest ? `?${rest}` : "" }, { replace: true });

      if (tourByKey(requested)) {
        launchedPaths.add(pathname);
        dispatch(startTour(requested));
      }
      return undefined;
    }

    if (import.meta.env.MODE === "test" && !allowAutoToursInTest) return undefined;
    if (launchedPaths.has(pathname)) return undefined;

    let timer;
    const check = () => {
      const picked = pickAutoTour(tourList, { seen, can, isDesktop, user, pathname, search });
      if (!picked) return;

      if (document.querySelector(OPEN_MODAL)) {
        timer = setTimeout(check, AUTO_TOUR_DELAY_MS);
        return;
      }

      launchedPaths.add(pathname);
      dispatch(startTour(picked.key, seenOlderVersion(picked, seen)));
    };
    timer = setTimeout(check, AUTO_TOUR_DELAY_MS);

    return () => clearTimeout(timer);
  }, [idle, active, pathname, search, seen, can, isDesktop, user, dispatch, navigate]);
}
