import { ChunkLoadError, isChunkLoadError } from "../components/utils/networkError";

/**
 * Adapta un `import()` de página al formato que espera `route.lazy`, que
 * devuelve `{ Component }` y no un element.
 *
 * A diferencia de React.lazy, el router resuelve estos módulos durante la
 * fase de matching (antes de renderizar), así que no hace falta Suspense: la
 * pantalla actual se queda mientras baja el chunk (ver NavigationProgress).
 * Si el fallo corresponde a un chunk ausente tras un despliegue, se relanza
 * como `ChunkLoadError` para que `ErrorFallback` ofrezca recargar.
 */
export default function lazyPage(factory) {
  return async () => {
    try {
      const mod = await factory();
      return { Component: mod.default };
    } catch (error) {
      throw isChunkLoadError(error) ? new ChunkLoadError(error) : error;
    }
  };
}
