/**
 * React
 */
import { useState } from "react";

/**
 * React Hook Form
 */
import { Controller, useFormContext, useWatch } from "react-hook-form";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";

/**
 * Hooks & Module
 */
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import EstudianteSearchField from "../../documentos/oficiales/EstudianteSearchField";
import { useGetRepresentantesDeudaQuery } from "../finanzasApi";

/**
 * Selector de destinatario (estudiante o representante responsable) en NuevaDeudaDialog.
 */
export default function DeudaDestinatarioField({ open, isSaving }) {
  const can = useCanAccess();
  const canEstudiantes = can({ permission: "usuarios.estudiante.show" });
  const canBuscarRepresentantes = can({ permission: "finanzas.deuda.create" });

  const { control, setValue } = useFormContext();
  const estudiante = useWatch({ control, name: "estudiante" });
  const representante = useWatch({ control, name: "representante" });

  const [representanteInput, setRepresentanteInput] = useState("");
  const [representanteSearch, setRepresentanteSearch] = useState("");

  const queryRepresentantes = representanteSearch.trim();
  const { data: representantes = [], isFetching: isBuscandoRepresentantes } = useGetRepresentantesDeudaQuery(
    { q: queryRepresentantes },
    {
      skip: !open || !canBuscarRepresentantes || Boolean(estudiante) || queryRepresentantes.length < 2,
    },
  );

  const sinDestinatario = !estudiante && !representante;

  return (
    <>
      {canEstudiantes ? (
        <Controller
          name="estudiante"
          control={control}
          render={({ field, fieldState }) => (
            <EstudianteSearchField
              value={field.value}
              error={fieldState.error?.message}
              onChange={(next) => {
                field.onChange(next);
                if (next) {
                  setValue("representante", null);
                  setRepresentanteInput("");
                  setRepresentanteSearch("");
                }
              }}
              required={false}
              label="Estudiante (opcional si indicas representante)"
            />
          )}
        />
      ) : (
        <Alert severity="info">
          No tienes permiso para buscar estudiantes. Busca al representante responsable por nombre o cédula.
        </Alert>
      )}

      {estudiante ? (
        <Alert severity="info">
          El cargo se asignará automáticamente al representante principal de este estudiante.
        </Alert>
      ) : (
        <Controller
          name="representante"
          control={control}
          render={({ field, fieldState }) => (
            <Autocomplete
              size="small"
              options={representantes}
              value={field.value}
              inputValue={representanteInput}
              loading={isBuscandoRepresentantes}
              disabled={!canBuscarRepresentantes || isSaving}
              filterOptions={(options) => options}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              getOptionLabel={(option) => `${option.name} · ${option.username}`}
              noOptionsText={
                queryRepresentantes.length < 2
                  ? "Escribe al menos 2 caracteres"
                  : "No se encontraron representantes"
              }
              onChange={(_event, next) => field.onChange(next)}
              onInputChange={(_event, nextInput, reason) => {
                setRepresentanteInput(nextInput);
                if (reason === "input" || reason === "clear") {
                  setRepresentanteSearch(nextInput);
                  if (reason === "input") field.onChange(null);
                }
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Representante responsable"
                  placeholder="Busca por nombre o cédula…"
                  required={sinDestinatario}
                  error={Boolean(fieldState.error)}
                  helperText={fieldState.error?.message}
                />
              )}
            />
          )}
        />
      )}
    </>
  );
}
