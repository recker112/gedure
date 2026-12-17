import { normalizeDireccion } from "../../../../components/form/rules";
import { normalizeCedula } from "../../rules";

const TEXT_NULLABLE_FIELDS = ["estado_nacimiento", "lugar_nacimiento", "observaciones"];
const ENUM_NULLABLE_FIELDS = ["lateralidad", "sector", "tipo_vivienda", "zona", "condicion_vivienda"];
const BOOL_NULLABLE_FIELDS = ["becado", "alojado"];

const boolToTriState = (value) => (value === true ? "si" : value === false ? "no" : "");
const triStateToBool = (value) => (value === "si" ? true : value === "no" ? false : null);

/** Valores iniciales para RHF en `NuevoEstudiantePanel` y `EstudiantePanel`. */
export function estudianteFormValues(estudiante = null) {
  return {
    nacionalidad: estudiante?.nacionalidad ?? "V",
    cedula: estudiante?.cedula ?? "",
    nombres: estudiante?.nombres ?? "",
    apellidos: estudiante?.apellidos ?? "",
    fecha_nacimiento: estudiante?.fecha_nacimiento ?? "",
    sexo: estudiante?.sexo ?? "",
    estado_nacimiento: estudiante?.estado_nacimiento ?? "",
    lugar_nacimiento: estudiante?.lugar_nacimiento ?? "",
    lateralidad: estudiante?.lateralidad ?? "",
    direccion: estudiante?.direccion ?? "",
    sector: estudiante?.sector ?? "",
    tipo_vivienda: estudiante?.tipo_vivienda ?? "",
    zona: estudiante?.zona ?? "",
    condicion_vivienda: estudiante?.condicion_vivienda ?? "",
    becado: boolToTriState(estudiante?.becado),
    alojado: boolToTriState(estudiante?.alojado),
    estado: estudiante?.estado ?? "activo",
    observaciones: estudiante?.observaciones ?? "",
  };
}

/** Cuerpo normalizado para `POST /estudiantes`. */
export function buildEstudiantePayload(values) {
  const nacionalidad = values.nacionalidad || "V";
  const body = {
    nacionalidad,
    cedula: normalizeCedula(String(values.cedula ?? "").trim()),
    nombres: String(values.nombres ?? "").trim(),
    apellidos: String(values.apellidos ?? "").trim(),
    fecha_nacimiento: String(values.fecha_nacimiento ?? "").trim(),
    sexo: values.sexo,
    estado: values.estado || "activo",
    direccion: normalizeDireccion(String(values.direccion ?? "")) || null,
  };

  for (const field of TEXT_NULLABLE_FIELDS) {
    body[field] = String(values[field] ?? "").trim() || null;
  }
  if (nacionalidad === "E") {
    body.estado_nacimiento = null;
  }
  for (const field of ENUM_NULLABLE_FIELDS) {
    body[field] = values[field] || null;
  }
  for (const field of BOOL_NULLABLE_FIELDS) {
    body[field] = triStateToBool(values[field]);
  }

  return body;
}

/** Calcula solo los campos que cambiaron respecto al estudiante original (`PATCH`). */
export function buildEstudianteDiff(values, original) {
  const next = buildEstudiantePayload(values);
  const prev = buildEstudiantePayload(estudianteFormValues(original));
  const diff = {};

  for (const [key, value] of Object.entries(next)) {
    if (value !== prev[key]) {
      diff[key] = value;
    }
  }

  return diff;
}
