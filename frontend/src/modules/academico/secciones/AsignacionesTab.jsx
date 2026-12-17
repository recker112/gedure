/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";

/**
 * Components
 */
import EmptyState from "../../../components/ui/EmptyState";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

/**
 * Modules
 */
import SaveBar from "../../usuarios/components/SaveBar";
import { useGetUsuariosQuery } from "../../usuarios/usuariosApi";
import { useSyncAsignacionesMutation } from "../academicoApi";

function initialMap(asignaciones = []) {
  const map = {};
  for (const a of asignaciones) {
    if (a.profesor) {
      map[a.materia_id] = {
        id: a.profesor.id,
        name: a.profesor.name,
        username: a.profesor.username,
      };
    }
  }
  return map;
}

function mapsEqual(a, b) {
  const keysA = Object.keys(a).filter((k) => a[k]?.id);
  const keysB = Object.keys(b).filter((k) => b[k]?.id);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((k) => a[k]?.id === b[k]?.id);
}

/**
 * Pestaña de profesores por materia del pensum de la sección:
 * selector de profesores activos con borrador y `SaveBar` (`PUT /academico/secciones/:id/asignaciones`).
 */
export default function AsignacionesTab({ seccion }) {
  const can = useCanAccess();
  const canUpdate = can({ permission: "academico.seccion.update" });
  const canUsuarios = can({ permission: "usuarios.show" });
  const periodoCerrado = seccion.periodo_escolar?.estado === "cerrado";
  const editable = canUpdate && !periodoCerrado;

  const savedMap = initialMap(seccion.asignaciones);
  const [draft, setDraft] = useState(() => savedMap);

  const { data: profesoresData } = useGetUsuariosQuery(
    { rol: "profesor", estado: "activos", per_page: 100 },
    { skip: !editable || !canUsuarios },
  );
  const profesores = profesoresData?.items ?? [];

  const [syncAsignaciones, { isLoading: saving }] = useSyncAsignacionesMutation();

  const pensum = seccion.pensum ?? [];
  const dirty = editable && !mapsEqual(draft, savedMap);

  const handleSave = async () => {
    const asignaciones = Object.entries(draft)
      .filter(([, prof]) => Boolean(prof?.id))
      .map(([materiaId, prof]) => ({
        materia_id: Number(materiaId),
        profesor_id: prof.id,
      }));

    await syncAsignaciones({ seccionId: seccion.id, asignaciones });
  };

  if (pensum.length === 0) {
    return (
      <EmptyState
        icon={MenuBookOutlinedIcon}
        title="Sin materias en el pensum"
        text="Configura primero el pensum de este grado en Planes y materias para asignar profesores."
      />
    );
  }

  return (
    <Stack spacing={2}>
      <Stack spacing={1.25}>
        {pensum.map((item) => {
          const currentProf = editable ? (draft[item.materia_id] ?? null) : (savedMap[item.materia_id] ?? null);
          const options = currentProf && !profesores.some((p) => p.id === currentProf.id)
            ? [currentProf, ...profesores]
            : profesores;

          return (
            <Box
              key={item.materia_id}
              sx={{
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                alignItems: { sm: "center" },
                justifyContent: "space-between",
                gap: 1.5,
                p: 1.75,
                border: 1,
                borderColor: "divider",
                borderRadius: 1.25,
                bgcolor: "background.surface",
              }}
            >
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {item.materia?.nombre ?? `Materia #${item.materia_id}`}
                  </Typography>
                  {item.materia?.codigo && (
                    <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                      ({item.materia.codigo})
                    </Typography>
                  )}
                  {item.materia?.es_pasantia && <Chip label="Pasantía" size="small" color="secondary" />}
                </Stack>
                {item.horas_semanales && (
                  <Typography variant="caption" color="textSecondary">
                    {item.horas_semanales} h/semana
                  </Typography>
                )}
              </Box>

              {editable ? (
                <Autocomplete
                  options={options}
                  value={currentProf}
                  onChange={(_e, next) =>
                    setDraft((prev) => ({
                      ...prev,
                      [item.materia_id]: next ?? null,
                    }))
                  }
                  getOptionLabel={(opt) => `${opt.name} (${opt.username})`}
                  isOptionEqualToValue={(a, b) => a.id === b.id}
                  noOptionsText="No hay profesores activos"
                  size="small"
                  disabled={saving}
                  sx={{ width: { xs: "100%", sm: 320 } }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label={`Profesor para ${item.materia?.nombre ?? "materia"}`}
                      placeholder="Sin asignar"
                    />
                  )}
                />
              ) : (
                <Typography variant="body2" color={currentProf ? "text.primary" : "text.secondary"}>
                  {currentProf ? currentProf.name : "Sin asignar"}
                </Typography>
              )}
            </Box>
          );
        })}
      </Stack>

      {dirty && (
        <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1.25, overflow: "hidden" }}>
          <SaveBar
            dirty={dirty}
            saving={saving}
            onDiscard={() => setDraft(savedMap)}
            onSave={handleSave}
          />
        </Box>
      )}
    </Stack>
  );
}
