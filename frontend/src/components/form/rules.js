/**
 * Reglas de validación de react-hook-form compartidas entre formularios.
 */
export const REQUIRED = "Campo requerido";

/**
 * Usuario, cédula o correo: el backend decide por la `@` si es correo. Aquí
 * solo se exige y se limita el largo; el formato lo valida el servidor.
 */
export const loginRules = {
  required: REQUIRED,
  validate: (value) => String(value ?? "").trim() !== "" || REQUIRED,
  maxLength: { value: 255, message: "Demasiado largo" },
};

/** Login: solo obligatoria. Una contraseña antigua más corta no debe quedar bloqueada en el cliente. */
export const passwordRules = {
  required: REQUIRED,
};

/** Crear o cambiar contraseña: mínimo 8 caracteres con al menos una letra y un número, como el backend. */
export const newPasswordRules = {
  required: REQUIRED,
  minLength: { value: 8, message: "Debe tener al menos 8 caracteres" },
  maxLength: { value: 255, message: "Demasiado larga" },
  validate: (value) => {
    const text = String(value ?? "");
    if (!/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(text) || !/\d/.test(text)) {
      return "Debe incluir al menos una letra y un número";
    }
    return true;
  },
};

/** Código de seguridad / 2FA: 6 caracteres. */
export const otpRules = {
  required: "El código es obligatorio",
  minLength: { value: 6, message: "El código tiene 6 caracteres" },
};

const TELEFONO_REGEX = /^0\d{3}-\d{7}$/;

/** Normaliza teléfonos venezolanos de 11 dígitos (`04121234567` -> `0412-1234567`). */
export function normalizeTelefono(value) {
  if (typeof value !== "string") return "";
  const digits = value.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  return value.trim();
}

export const telefonoRules = {
  validate: (v) => {
    const raw = String(v ?? "").trim();
    if (!raw) return true;
    return TELEFONO_REGEX.test(normalizeTelefono(raw)) || "Usa un teléfono venezolano válido (ej. 0412-1234567)";
  },
};

export const requiredTelefonoRules = {
  required: REQUIRED,
  validate: (v) => {
    const raw = String(v ?? "").trim();
    if (!raw) return REQUIRED;
    return TELEFONO_REGEX.test(normalizeTelefono(raw)) || "Usa un teléfono venezolano válido (ej. 0412-1234567)";
  },
};

const DIRECCION_MIN = 10;
const DIRECCION_MAX = 255;
const DIRECCION_CHARS_REGEX = /^[\p{L}\p{N}\s.,#\-/°ºª()':]+$/u;
const DIRECCION_ERROR = `Introduce una dirección válida (al menos ${DIRECCION_MIN} caracteres, con calle, sector o referencia)`;

/** Limpia bordes y colapsa espacios repetidos o saltos de línea. */
export function normalizeDireccion(value) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim();
}

export function validateDireccion(value) {
  const clean = normalizeDireccion(String(value ?? ""));
  const words = clean.split(" ").filter(Boolean);
  const letters = (clean.match(/\p{L}/gu) ?? []).length;

  if (
    clean.length < DIRECCION_MIN ||
    clean.length > DIRECCION_MAX ||
    words.length < 2 ||
    letters < 3 ||
    !DIRECCION_CHARS_REGEX.test(clean)
  ) {
    return DIRECCION_ERROR;
  }

  return true;
}

export const direccionRules = {
  validate: (v) => {
    const clean = normalizeDireccion(String(v ?? ""));
    if (!clean) return true;
    return validateDireccion(clean);
  },
};

export const requiredDireccionRules = {
  required: REQUIRED,
  validate: (v) => {
    const clean = normalizeDireccion(String(v ?? ""));
    if (!clean) return REQUIRED;
    return validateDireccion(clean);
  },
};

/** Señal del backend de que el código se agotó (5 fallos): hay que pedir otro. */
export const isOtpExhausted = (message) => typeof message === "string" && /superado el número de intentos/i.test(message);
