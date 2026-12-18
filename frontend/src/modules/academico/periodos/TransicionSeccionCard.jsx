/**
 * MUI
 */
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import FormControl from "@mui/material/FormControl";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

function labelSeccionDestino(sec) {
  return `${sec.grado.nombre} ${sec.letra} · ${sec.plan.nombre}`;
}

function opcionesDestinoPara(seccionOrigen, resultado, seccionesDestino) {
  if (resultado === "repitiente") {
    const mismoGrado = seccionesDestino.filter((s) => s.grado_id === seccionOrigen.grado.id);
    return mismoGrado.length > 0 ? mismoGrado : seccionesDestino;
  }

  if (resultado === "promovida") {
    if (seccionOrigen.accion_sugerida === "elegir_plan") {
      const primerAnioMedia = seccionesDestino.filter(
        (s) => s.plan.nivel === "media_tecnica" && s.grado.orden === 1,
      );
      return primerAnioMedia.length > 0 ? primerAnioMedia : seccionesDestino;
    }

    if (seccionOrigen.grado_destino_sugerido) {
      const siguiente = seccionesDestino.filter((s) => s.grado_id === seccionOrigen.grado_destino_sugerido.id);
      if (siguiente.length > 0) return siguiente;
    }

    const mismoPlan = seccionesDestino.filter((s) => s.plan.id === seccionOrigen.plan.id);
    return mismoPlan.length > 0 ? mismoPlan : seccionesDestino;
  }

  return [];
}

/**
 * Tarjeta de una sección origen dentro del asistente de transición con las
 * decisiones editables por estudiante (acción, sección destino y materias pendientes).
 */
export default function TransicionSeccionCard({
  seccion,
  seccionesDestino,
  decisiones,
  disabled,
  onChangeDecision,
}) {
  const titulo = `${seccion.grado.nombre} ${seccion.letra} · ${seccion.plan.nombre}`;
  const sugerenciaLabel =
    seccion.accion_sugerida === "elegir_plan"
      ? "Elegir mención de Media Técnica"
      : seccion.accion_sugerida === "egresada"
        ? "Año de egreso"
        : seccion.grado_destino_sugerido
          ? `Promueve a ${seccion.grado_destino_sugerido.nombre}`
          : "Promoción";

  const pensumOrigen = seccion.pensum_origen ?? [];

  return (
    <Box
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 1.5,
        bgcolor: "background.surface",
        overflow: "hidden",
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        sx={{
          px: 2.5,
          py: 1.75,
          borderBottom: 1,
          borderColor: "divider",
          alignItems: { sm: "center" },
          justifyContent: "space-between",
          bgcolor: "background.paper",
        }}
      >
        <Box>
          <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
            {titulo}
          </Typography>
          <Typography variant="caption" color="textSecondary">
            {seccion.inscripciones.length === 1
              ? "1 estudiante activo"
              : `${seccion.inscripciones.length} estudiantes activos`}
          </Typography>
        </Box>
        <Chip
          size="small"
          label={sugerenciaLabel}
          color={
            seccion.accion_sugerida === "elegir_plan"
              ? "warning"
              : seccion.accion_sugerida === "egresada"
                ? "primary"
                : "info"
          }
          variant="outlined"
        />
      </Stack>

      <Box sx={{ overflowX: "auto" }}>
        <Box
          component="table"
          aria-label={`Transición de ${titulo}`}
          sx={{
            width: "100%",
            borderCollapse: "collapse",
            textAlign: "left",
            "& th": {
              px: 2,
              py: 1.25,
              fontSize: 11.5,
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "text.secondary",
              borderBottom: 1,
              borderColor: "divider",
              whiteSpace: "nowrap",
            },
            "& td": {
              px: 2,
              py: 1.4,
              borderBottom: 1,
              borderColor: "divider",
              verticalAlign: "top",
            },
          }}
        >
          <thead>
            <tr>
              <th scope="col">Estudiante</th>
              <th scope="col" style={{ width: 170 }}>Decisión</th>
              <th scope="col" style={{ minWidth: 240 }}>Sección destino</th>
              {seccion.permite_materias_pendientes && (
                <th scope="col" style={{ minWidth: 240 }}>Materias pendientes</th>
              )}
            </tr>
          </thead>
          <tbody>
            {seccion.inscripciones.map((insc) => {
              const nombre = `${insc.estudiante.apellidos}, ${insc.estudiante.nombres}`;
              const dec = decisiones[insc.inscripcion_id];

              if (insc.ya_inscrito_destino || !dec) {
                return (
                  <tr key={insc.inscripcion_id}>
                    <td>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {nombre}
                      </Typography>
                      <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                        {insc.estudiante.cedula}
                      </Typography>
                    </td>
                    <td colSpan={seccion.permite_materias_pendientes ? 3 : 2}>
                      <Chip size="small" label="Ya inscrito en el periodo destino" color="success" variant="outlined" />
                    </td>
                  </tr>
                );
              }

              const necesitaDestino = dec.resultado === "promovida" || dec.resultado === "repitiente";
              const opcionesDestino = necesitaDestino
                ? opcionesDestinoPara(seccion, dec.resultado, seccionesDestino)
                : [];
              const faltaDestino = necesitaDestino && !dec.seccion_destino_id;
              const selectedMaterias = pensumOrigen.filter((m) => dec.materias_pendientes.includes(m.id));
              const superaTope = dec.materias_pendientes.length > 2;

              return (
                <tr key={insc.inscripcion_id}>
                  <td>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {nombre}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                      {insc.estudiante.cedula}
                    </Typography>
                  </td>
                  <td>
                    <FormControl size="small" fullWidth disabled={disabled}>
                      <Select
                        aria-label={`Decisión para ${nombre}`}
                        value={dec.resultado}
                        onChange={(e) => {
                          const nextResultado = e.target.value;
                          const nextDestino =
                            nextResultado === "promovida"
                              ? (insc.seccion_destino_sugerida_id ?? null)
                              : nextResultado === "repitiente"
                                ? (insc.seccion_repitiente_sugerida_id ?? null)
                                : null;
                          onChangeDecision(insc.inscripcion_id, {
                            resultado: nextResultado,
                            seccion_destino_id: nextDestino,
                            materias_pendientes:
                              nextResultado === "promovida" || nextResultado === "repitiente"
                                ? dec.materias_pendientes
                                : [],
                          });
                        }}
                      >
                        <MenuItem value="promovida">Promover</MenuItem>
                        <MenuItem value="repitiente">Repite</MenuItem>
                        <MenuItem value="egresada">Egresa</MenuItem>
                        <MenuItem value="retirada">Retirado</MenuItem>
                      </Select>
                    </FormControl>
                  </td>
                  <td>
                    {necesitaDestino ? (
                      <FormControl size="small" fullWidth error={faltaDestino} disabled={disabled}>
                        <Select
                          displayEmpty
                          aria-label={`Sección destino para ${nombre}`}
                          value={dec.seccion_destino_id ? String(dec.seccion_destino_id) : ""}
                          onChange={(e) =>
                            onChangeDecision(insc.inscripcion_id, {
                              seccion_destino_id: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                        >
                          <MenuItem value="">
                            <em>Selecciona una sección destino…</em>
                          </MenuItem>
                          {opcionesDestino.map((secDest) => (
                            <MenuItem key={secDest.id} value={String(secDest.id)}>
                              {labelSeccionDestino(secDest)}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    ) : (
                      <Typography variant="caption" color="textSecondary">
                        {dec.resultado === "egresada" ? "Marcará al estudiante como egresado" : "Sin inscripción nueva"}
                      </Typography>
                    )}
                  </td>
                  {seccion.permite_materias_pendientes && (
                    <td>
                      {necesitaDestino ? (
                        <Stack spacing={0.5}>
                          <Autocomplete
                            multiple
                            disableCloseOnSelect
                            size="small"
                            options={pensumOrigen}
                            value={selectedMaterias}
                            disabled={disabled}
                            onChange={(_e, next) =>
                              onChangeDecision(insc.inscripcion_id, {
                                materias_pendientes: next.map((m) => m.id),
                              })
                            }
                            getOptionLabel={(opt) => opt.nombre_corto || opt.nombre}
                            isOptionEqualToValue={(a, b) => a.id === b.id}
                            noOptionsText="Sin materias en el pensum"
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                placeholder={selectedMaterias.length === 0 ? "Ninguna" : ""}
                                aria-label={`Materias pendientes para ${nombre}`}
                              />
                            )}
                          />
                          {superaTope && (
                            <Typography variant="caption" color="warning.main" sx={{ fontWeight: 600 }}>
                              {dec.materias_pendientes.length} pendientes (supera el tope orientativo de 2)
                            </Typography>
                          )}
                        </Stack>
                      ) : (
                        <Typography variant="caption" color="textSecondary">
                          No aplica
                        </Typography>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </Box>
      </Box>
    </Box>
  );
}
