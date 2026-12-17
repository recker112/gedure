/**
 * React
 */
import { useRef, useState } from "react";

/**
 * MUI
 */
import { DatePicker } from "@mui/x-date-pickers/DatePicker";

/**
 * Components
 */
import dayjs, { INVALID_DATE, ISO_DATE, parseIsoDate } from "../../utils/dayjs";
import DateProvider from "./DateProvider";
import { pickerPopoverSlotProps } from "./pickerSlotProps";

const BIRTHDATE_VIEWS = ["year", "month", "day"];

/** Acepta `"YYYY-MM-DD"` o un dayjs (para `minDate`/`maxDate`). */
const toDayjs = (value) => (dayjs.isDayjs(value) ? value : parseIsoDate(value) ?? undefined);

/**
 * Selector de fecha controlado (`DatePicker` de MUI X) cuyo valor es la cadena
 * `"YYYY-MM-DD"` (o `""` si está vacío): la conversión a/desde dayjs ocurre
 * aquí, en el borde. Mientras la fecha escrita está a medias o no existe,
 * `onChange` recibe `INVALID_DATE` (al salir del campo si está incompleta)
 * para que la validación la rechace sin borrar lo que se escribe.
 *
 * `birthdate` lo prepara para fechas de nacimiento (abre en el año, recorre
 * año → mes → día y bloquea fechas futuras).
 */
export default function DateInput({
  value,
  onChange,
  onBlur,
  name,
  label,
  error = false,
  helperText = "",
  disabled = false,
  required = false,
  fullWidth = false,
  size,
  autoComplete,
  inputRef,
  birthdate = false,
  minDate,
  maxDate,
  disableFuture,
  openTo,
  views,
  onError,
}) {
  const [draft, setDraft] = useState(null);
  const fieldRef = useRef(null);
  const pickerValue = value === INVALID_DATE ? draft : parseIsoDate(value);

  const handleChange = (next) => {
    const invalid = Boolean(next) && !next.isValid();
    setDraft(invalid ? next : null);
    if (!next) onChange("");
    else if (invalid) onChange(INVALID_DATE);
    else onChange(next.format(ISO_DATE));
  };

  const handleBlur = (event) => {
    onBlur?.(event);
    if (event.currentTarget.contains(event.relatedTarget)) return;
    const sections = fieldRef.current?.getSections() ?? [];
    if (value === "" && sections.some((section) => section.value !== "")) onChange(INVALID_DATE);
  };

  return (
    <DateProvider>
      <DatePicker
        value={pickerValue}
        onChange={handleChange}
        onError={onError}
        name={name}
        label={label}
        disabled={disabled}
        inputRef={inputRef}
        disableFuture={disableFuture ?? birthdate}
        minDate={toDayjs(minDate)}
        maxDate={toDayjs(maxDate)}
        openTo={openTo ?? (birthdate ? "year" : undefined)}
        views={views ?? (birthdate ? BIRTHDATE_VIEWS : undefined)}
        slotProps={{
          ...pickerPopoverSlotProps,
          field: { fieldRef },
          textField: {
            fullWidth,
            size,
            required,
            error,
            helperText,
            onBlur: handleBlur,
            slotProps: autoComplete ? { htmlInput: { autoComplete } } : undefined,
          },
        }}
      />
    </DateProvider>
  );
}
