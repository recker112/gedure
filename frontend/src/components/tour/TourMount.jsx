import { lazy, Suspense } from "react";
import { useDispatch, useSelector } from "react-redux";
import { endTour, selectTourActive } from "../../store/reducers/tour/tourSlice";
import TourBoundary from "./TourBoundary";

const TourHost = lazy(() => import("./TourHost"));

export default function TourMount() {
  const active = useSelector(selectTourActive);
  const dispatch = useDispatch();

  if (!active) return null;

  return (
    <TourBoundary onError={() => dispatch(endTour())}>
      <Suspense fallback={null}>
        <TourHost />
      </Suspense>
    </TourBoundary>
  );
}
