/**
 * MUI
 */
import TextField from "@mui/material/TextField";

/**
 * RHF
 */
import { useController, useFormContext } from "react-hook-form";

/** TextField conectado a react-hook-form (el error del campo va en helperText). */
export function InputHook({ name, rules = null, defaultValue = "", helperText = "", type = "text", required, onChange, onBlur, ...rest }) {
  const { control } = useFormContext();

  const {
    field: { ref, onChange: fieldOnChange, onBlur: fieldOnBlur, ...inputProps },
    fieldState: { invalid, error },
  } = useController({ name, control, rules, defaultValue });

  const isRequired = required ?? Boolean(rules?.required);

  return (
    <TextField
      type={type}
      inputRef={ref}
      required={isRequired}
      {...inputProps}
      {...rest}
      onChange={(event) => {
        fieldOnChange(event);
        onChange?.(event);
      }}
      onBlur={(event) => {
        fieldOnBlur(event);
        onBlur?.(event);
      }}
      error={invalid}
      helperText={error ? error.message : helperText}
    />
  );
}
