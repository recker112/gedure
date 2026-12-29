import { Controller, useFormContext } from "react-hook-form";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";

import { InputHook } from "../../../components/form/inputs/InputHook";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import { useGetPlanesQuery, useGetSeccionesQuery } from "../../academico/academicoApi";
import { ROLE_OPTIONS } from "../comunicacionLabels";

/**
 * Selectores de audiencia y cálculo de destinatarios dentro de ComunicadoPanel.
 */
export default function ComunicadoAudienciaSection({
  audienciaTipo,
  preview,
  previewing,
  onPreview,
  onPreviewChange,
}) {
  const can = useCanAccess();
  const {
    control,
    formState: { errors },
  } = useFormContext();

  const canPlanes = can({ permission: "academico.plan.show" });
  const canSecciones = can({ permission: "academico.seccion.show" });

  const { data: planesData } = useGetPlanesQuery(undefined, {
    skip: !canPlanes || !["plan", "grado"].includes(audienciaTipo),
  });
  const { data: seccionesData } = useGetSeccionesQuery(
    { per_page: 100 },
    { skip: !canSecciones || audienciaTipo !== "seccion" },
  );

  const planes = planesData?.data ?? [];
  const grados = planes.flatMap((plan) =>
    (plan.grados ?? []).map((grado) => ({
      id: grado.id,
      label: `${plan.nombre} · ${grado.nombre}`,
    })),
  );
  const secciones = seccionesData?.data ?? [];

  return (
    <>
      {audienciaTipo === "roles" && (
        <Controller
          name="roles"
          control={control}
          rules={{ validate: (v) => (Array.isArray(v) && v.length > 0) || "Selecciona al menos un rol." }}
          render={({ field }) => (
            <Box>
              <Typography variant="caption" color="textSecondary" sx={{ display: "block", mb: 0.5 }}>
                Roles destinatarios
              </Typography>
              <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
                {ROLE_OPTIONS.map((opt) => {
                  const checked = field.value.includes(opt.value);
                  return (
                    <FormControlLabel
                      key={opt.value}
                      control={
                        <Checkbox
                          size="small"
                          checked={checked}
                          onChange={() => {
                            const next = checked
                              ? field.value.filter((item) => item !== opt.value)
                              : [...field.value, opt.value];
                            field.onChange(next);
                            onPreviewChange(null);
                          }}
                        />
                      }
                      label={opt.label}
                    />
                  );
                })}
              </Stack>
              {errors.roles && (
                <Typography variant="caption" color="error">
                  {errors.roles.message}
                </Typography>
              )}
            </Box>
          )}
        />
      )}

      {audienciaTipo === "plan" && (
        <InputHook
          name="plan_id"
          select
          label="Plan de estudio"
          size="small"
          fullWidth
          rules={{ required: "Selecciona un plan de estudio." }}
        >
          {planes.map((plan) => (
            <MenuItem key={plan.id} value={String(plan.id)}>
              {plan.nombre}
            </MenuItem>
          ))}
        </InputHook>
      )}

      {audienciaTipo === "grado" && (
        <InputHook
          name="grado_id"
          select
          label="Grado o año"
          size="small"
          fullWidth
          rules={{ required: "Selecciona un grado." }}
        >
          {grados.map((grado) => (
            <MenuItem key={grado.id} value={String(grado.id)}>
              {grado.label}
            </MenuItem>
          ))}
        </InputHook>
      )}

      {audienciaTipo === "seccion" && (
        <InputHook
          name="seccion_ids"
          select
          label="Secciones"
          size="small"
          fullWidth
          rules={{ validate: (v) => (Array.isArray(v) && v.length > 0) || "Selecciona al menos una sección." }}
          onChange={() => onPreviewChange(null)}
          slotProps={{
            select: {
              multiple: true,
              renderValue: (selected) =>
                secciones
                  .filter((s) => selected.includes(String(s.id)))
                  .map((s) => `${s.grado?.nombre_corto ?? ""} ${s.letra}`.trim())
                  .join(", "),
            },
          }}
        >
          {secciones.map((sec) => (
            <MenuItem key={sec.id} value={String(sec.id)}>
              {sec.grado?.nombre_corto ?? sec.grado?.nombre} {sec.letra}
            </MenuItem>
          ))}
        </InputHook>
      )}

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
        <Button
          type="button"
          variant="outlined"
          size="small"
          startIcon={<GroupOutlinedIcon />}
          disabled={previewing}
          onClick={onPreview}
        >
          {previewing ? "Calculando..." : "Calcular destinatarios"}
        </Button>
        {preview && (
          <Typography variant="body2" color="textSecondary">
            <strong>{preview.total}</strong> destinatarios activos
          </Typography>
        )}
      </Stack>

      {preview && preview.muestra?.length > 0 && (
        <Alert severity="info" sx={{ py: 0.75 }}>
          <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.75 }}>
            {preview.muestra.slice(0, 6).map((u) => (
              <Chip key={u.id} size="small" label={u.name} variant="outlined" />
            ))}
          </Stack>
        </Alert>
      )}
    </>
  );
}
