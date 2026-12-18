import { NOTA_MAXIMA, NOTA_MINIMA } from "../notasLabels";

export const cellKey = (inscripcionId, evalId) => `${inscripcionId}:${evalId}`;

export function buildSavedCells(estudiantes, evaluaciones) {
  const map = {};
  for (const est of estudiantes) {
    for (const ev of evaluaciones) {
      const cell = est.calificaciones?.[ev.id] ?? est.calificaciones?.[String(ev.id)];
      map[cellKey(est.inscripcion_id, ev.id)] =
        cell?.nota_numerica != null ? String(cell.nota_numerica) : "";
    }
  }
  return map;
}

export function parseParcial(raw) {
  const trimmed = String(raw ?? "").trim().replace(",", ".");
  if (trimmed === "") return { empty: true, valid: true, value: null };
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return { empty: false, valid: false, value: null };
  const n = Number(trimmed);
  const valid = Number.isFinite(n) && n >= 0 && n <= NOTA_MAXIMA;
  return { empty: false, valid, value: valid ? n : null };
}

export function computeRowSummary(est, evaluaciones, sourceMap, porcentajeTotal) {
  let acumulado = 0;
  let faltantes = 0;
  let hasInvalid = false;

  for (const ev of evaluaciones) {
    const parsed = parseParcial(sourceMap[cellKey(est.inscripcion_id, ev.id)]);
    if (!parsed.valid) {
      hasInvalid = true;
    } else if (parsed.value !== null) {
      acumulado += parsed.value * (ev.porcentaje / 100);
    } else {
      faltantes += 1;
    }
  }

  const roundedAcum = Math.round(acumulado * 100) / 100;
  let proyectada = null;
  if (!hasInvalid && porcentajeTotal === 100 && faltantes === 0 && evaluaciones.length > 0) {
    proyectada = Math.min(NOTA_MAXIMA, Math.max(NOTA_MINIMA, Math.floor(acumulado + 0.5)));
  }

  return { acumulado: roundedAcum, faltantes, proyectada };
}
