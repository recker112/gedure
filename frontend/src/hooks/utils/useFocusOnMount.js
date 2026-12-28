import { useEffect, useRef } from "react";

/** Enfoca el elemento referenciado al montarse (accesibilidad). */
export function useFocusOnMount() {
  const ref = useRef(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  return ref;
}
