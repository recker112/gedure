import { useDispatch, useSelector } from "react-redux";
import { endTour, selectSeenTours, startTour } from "../../store/reducers/tour/tourSlice";
import { useCanAccess } from "../auth/useCanAccess";
import { useSessionUser } from "../auth/useSessionUser";
import { useIsDesktop } from "../theme/useIsDesktop";
import { tourByKey, tourList } from "../../tours/registry";
import { hasVisibleSteps } from "../../tours/tourEngine";

/**
 * Acceso a las guías interactivas desde la interfaz (Ayuda, botones de lanzamiento).
 */
export function useTour() {
  const dispatch = useDispatch();
  const can = useCanAccess();
  const user = useSessionUser();
  const isDesktop = useIsDesktop();
  const seen = useSelector(selectSeenTours);

  const available = tourList.filter(
    (tour) =>
      can(tour) &&
      (typeof tour.visible === "function" ? tour.visible(user) : true) &&
      hasVisibleSteps(tour, { can, isDesktop }),
  );

  const start = (key) => {
    if (!tourByKey(key)) {
      console.warn(`Guía desconocida: "${key}".`);
      return;
    }
    dispatch(startTour(key));
  };

  const stop = () => {
    dispatch(endTour());
  };

  const isSeen = (key) => (seen[key]?.version ?? 0) >= (tourByKey(key)?.version ?? Infinity);

  return { start, stop, isSeen, available };
}
