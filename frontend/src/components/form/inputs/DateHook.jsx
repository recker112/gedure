/**
 * React
 */
import { useState } from "react";

/**
 * RHF
 */
import { useController, useFormContext } from "react-hook-form";

/**
 * Components
 */
import { INVALID_DATE } from "../../utils/dayjs";
import DateInput from "./DateInput";

const PICKER_ERRORS = {
  invalidDate: "Fecha no válida",
  disableFuture: "La fecha no puede ser futura",
  disablePast: "La fecha no puede ser pasada",
  minDate: "Fecha fuera de rango",
  maxDate: "Fecha fuera de rango",
};

/** `validate` de react-hook-form como objeto (admite función u objeto). */
const asValidateMap = (validate) => (typeof validate === "function" ? { rule: validate } : (validate ?? {}));

/**
 * Fecha con `DatePicker` de MUI X dentro de un `FormProvider`. El valor del
 * formulario es `"YYYY-MM-DD"` (`""` si está vacío) y marca `required`
 * automáticamente cuando `rules?.required` está definido.
 */
export function DateHook({ name, rules = null, defaultValue = "", helperText = "", required, ...rest }) {
  const { control } = useFormContext();
  const [pickerError, setPickerError] = useState(null);

  const {
    field: { ref, value, onChange, onBlur },
    fieldState: { invalid, error },
  } = useController({
    name,
    control,
    defaultValue,
    rules: {
      ...rules,
      validate: {
        complete: (v) => v !== INVALID_DATE || PICKER_ERRORS.invalidDate,
        ...asValidateMap(rules?.validate),
        range: () => !pickerError || (PICKER_ERRORS[pickerError] ?? PICKER_ERRORS.invalidDate),
      },
    },
  });

  const isRequired = required ?? Boolean(rules?.required);

  return (
    <DateInput
      {...rest}
      name={name}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      inputRef={ref}
      required={isRequired}
      onError={setPickerError}
      error={invalid}
      helperText={error ? error.message : helperText}
    />
  );
}
