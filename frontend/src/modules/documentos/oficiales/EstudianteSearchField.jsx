import { useState } from "react";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import { useGetEstudiantesQuery } from "../../usuarios/usuariosApi";

const formatOption = (opt) =>
  `${opt.apellidos ?? ""}, ${opt.nombres ?? ""} (${opt.nacionalidad ?? "V"}-${opt.cedula ?? ""})`;

/** Buscador remoto de estudiantes reutilizable en los diálogos de emisión oficial. */
export default function EstudianteSearchField({
  value,
  onChange,
  disabled = false,
  required = true,
  label = "Estudiante",
  error = null,
}) {
  const [searchQ, setSearchQ] = useState("");
  const [inputValue, setInputValue] = useState(value ? formatOption(value) : "");

  const { data, isFetching } = useGetEstudiantesQuery({
    q: searchQ.trim() || undefined,
    per_page: 10,
  });

  const options = data?.items ?? [];

  return (
    <Autocomplete
      size="small"
      options={options}
      value={value}
      inputValue={inputValue}
      loading={isFetching}
      disabled={disabled}
      filterOptions={(x) => x}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      getOptionLabel={formatOption}
      noOptionsText="Sin estudiantes encontrados"
      onChange={(_e, next) => onChange?.(next)}
      onInputChange={(_e, nextInput, reason) => {
        setInputValue(nextInput);
        if (reason === "input" || reason === "clear") setSearchQ(nextInput);
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          required={required}
          label={label}
          placeholder="Buscar por nombre, apellido o cédula…"
          error={Boolean(error)}
          helperText={error ?? ""}
        />
      )}
    />
  );
}
