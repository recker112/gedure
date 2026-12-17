/**
 * Reglas de validación de formulario para personas, equivalentes a
 * `ReglasUsuario.php` y `App\Rules\Cedula` en el backend.
 */
import { REQUIRED } from "../../components/form/rules";

const CEDULA_REGEX = /^E?\d{5,10}$/;
const USERNAME_REGEX = /^[A-Za-z0-9._-]{3,50}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEFONO_REGEX = /^0\d{3}-\d{7}$/;
const ROLES_CON_CEDULA = new Set(["profesor", "representante"]);

/**
 * Normaliza una cédula escrita a mano (`V-12.345.678` -> `12345678`,
 * `e-84.123.456` -> `E84123456`). Si no tiene forma de cédula, la devuelve tal cual.
 */
export function normalizeCedula(value) {
  if (typeof value !== "string") return value;
  const clean = value.replace(/[\s.-]/g, "").toUpperCase().replace(/^V(?=\d)/, "");
  return /^E?\d+$/.test(clean) ? clean : value.trim();
}

/** Normaliza teléfonos venezolanos de 11 dígitos (`04121234567` -> `0412-1234567`). */
export function normalizeTelefono(value) {
  if (typeof value !== "string") return "";
  const digits = value.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  return value.trim();
}

export function requiresCedula(roles = []) {
  return roles.some((role) => ROLES_CON_CEDULA.has(role));
}

export const nameRules = {
  required: REQUIRED,
  validate: (v) => String(v ?? "").trim() !== "" || REQUIRED,
  maxLength: { value: 255, message: "Máximo 255 caracteres" },
};

export const emailRules = {
  required: REQUIRED,
  maxLength: { value: 255, message: "Máximo 255 caracteres" },
  validate: (v) => EMAIL_REGEX.test(String(v ?? "").trim()) || "Introduce un correo válido",
};

export function usernameRules(roles = []) {
  const needsCedula = requiresCedula(roles);
  return {
    required: REQUIRED,
    maxLength: { value: 50, message: "Máximo 50 caracteres" },
    validate: (v) => {
      const normalized = normalizeCedula(String(v ?? ""));
      if (needsCedula) {
        return CEDULA_REGEX.test(normalized) || "Debe ser una cédula válida (5 a 10 dígitos, o prefijo E)";
      }
      return USERNAME_REGEX.test(normalized) || "Usa entre 3 y 50 caracteres (letras, números, punto, guion o guion bajo)";
    },
  };
}

export const telefonoRules = {
  validate: (v) => {
    const raw = String(v ?? "").trim();
    if (!raw) return true;
    return TELEFONO_REGEX.test(normalizeTelefono(raw)) || "Usa un teléfono venezolano válido (ej. 0412-1234567)";
  },
};

export const direccionRules = {
  maxLength: { value: 255, message: "Máximo 255 caracteres" },
};
