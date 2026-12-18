/**
 * React
 */
import { useMemo, useState } from "react";

/**
 * React Router
 */
import { useSearchParams } from "react-router-dom";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import FilterAltOffOutlinedIcon from "@mui/icons-material/FilterAltOffOutlined";
import GradingOutlinedIcon from "@mui/icons-material/GradingOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";

/**
 * Components
 */
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import SectionLabel from "../../../components/ui/SectionLabel";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Modules
 */
import { ESTADO_LAPSO_META, ESTADO_PERIODO_META } from "../../academico/academicoLabels";
import { useGetPanelNotasQuery } from "../notasApi";
import { estadoCargaBanner } from "../notasLabels";
import NotasSeccionCard from "./NotasSeccionCard";

/**
 * Hub de Notas (`/gedure/notas`): selector de periodo y lapso, estado de
 * apertura de carga y tarjetas de secciones/materias accesibles para el usuario.
 */
export default function NotasPage() {
  useTitleHook("Carga de notas");

  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("");

  const rawPeriodo = Number(searchParams.get("periodo"));
  const rawLapso = Number(searchParams.get("lapso"));
  const periodoParam = Number.isInteger(rawPeriodo) && rawPeriodo > 0 ? rawPeriodo : undefined;
  const lapsoParam = Number.isInteger(rawLapso) && rawLapso > 0 ? rawLapso : undefined;

  const can = useCanAccess();
  const canUpdate = can({ permission: "notas.nota.update" });
  const hasGlobalView = can({ permission: ["notas.nota.show", "notas.nota.corregir"] });

  const { data: panel, isLoading, isFetching, isError, refetch } = useGetPanelNotasQuery({
    ...(periodoParam ? { periodo_escolar_id: periodoParam } : {}),
    ...(lapsoParam ? { lapso_id: lapsoParam } : {}),
  });

  const periodos = panel?.periodos ?? [];
  const periodo = panel?.periodo ?? null;
  const lapsos = periodo?.lapsos ?? [];
  const lapsoSeleccionado = panel?.lapso_seleccionado ?? null;
  const secciones = useMemo(() => panel?.secciones ?? [], [panel?.secciones]);

  const planesDisponibles = useMemo(
    () => Array.from(new Set(secciones.map((s) => s.plan).filter(Boolean))),
    [secciones],
  );

  const filteredSecciones = useMemo(() => {
    const q = search.trim().toLowerCase();
    return secciones
      .filter((sec) => (!planFilter ? true : sec.plan === planFilter))
      .map((sec) => {
        if (!q) return sec;
        const secMatch =
          `${sec.grado} ${sec.letra} ${sec.plan} ${sec.codigo ?? ""}`.toLowerCase().includes(q);
        if (secMatch) return sec;
        const matchingMaterias = (sec.materias ?? []).filter((m) =>
          `${m.nombre} ${m.codigo ?? ""} ${m.profesor?.name ?? ""}`.toLowerCase().includes(q),
        );
        if (matchingMaterias.length === 0) return null;
        return { ...sec, materias: matchingMaterias };
      })
      .filter(Boolean);
  }, [secciones, planFilter, search]);

  const handlePeriodoChange = (e) => {
    const next = new URLSearchParams(searchParams);
    next.set("periodo", String(e.target.value));
    next.delete("lapso");
    setSearchParams(next, { replace: true });
    setPlanFilter("");
  };

  const handleLapsoChange = (e) => {
    const next = new URLSearchParams(searchParams);
    if (periodo?.id) next.set("periodo", String(periodo.id));
    next.set("lapso", String(e.target.value));
    setSearchParams(next, { replace: true });
  };

  const hasLocalFilters = Boolean(planFilter || search.trim());
  const banner = estadoCargaBanner(periodo, lapsoSeleccionado);
  const canEditLapso =
    canUpdate &&
    periodo?.estado !== "cerrado" &&
    lapsoSeleccionado?.estado === "activo" &&
    Boolean(lapsoSeleccionado?.carga_abierta);

  return (
    <Box>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ alignItems: { sm: "flex-end" }, justifyContent: "space-between" }}
      >
        <Box>
          <SectionLabel sx={{ mb: 0.5 }}>
            {hasGlobalView ? "Administración · Notas" : "Docencia · Notas"}
          </SectionLabel>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
            Carga de notas
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
            Selecciona una materia para registrar las calificaciones definitivas del lapso o consultar su historial.
          </Typography>
        </Box>

        {lapsoSeleccionado && (
          <Chip
            size="small"
            color={canEditLapso ? "success" : "default"}
            label={canEditLapso ? "Carga abierta" : "Solo lectura"}
            sx={{ alignSelf: { xs: "flex-start", sm: "flex-end" }, flexShrink: 0 }}
          />
        )}
      </Stack>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      {isLoading && (
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={44} />
          <Skeleton variant="rounded" height={160} />
          <Skeleton variant="rounded" height={160} />
        </Stack>
      )}

      {!isLoading && isError && (
        <LoadError title="No se pudo cargar el panel de notas" onRetry={refetch} />
      )}

      {!isLoading && !isError && !periodo && (
        <EmptyState
          icon={GradingOutlinedIcon}
          title="No hay periodos escolares registrados"
          text="Crea y activa un periodo escolar en el módulo Académico para comenzar a cargar calificaciones."
        />
      )}

      {!isLoading && !isError && periodo && (
        <Stack spacing={2.5} sx={{ opacity: isFetching ? 0.75 : 1, transition: "opacity 150ms ease" }}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ alignItems: { md: "center" } }}>
            <FormControl size="small" sx={{ minWidth: { xs: "100%", md: 205 } }}>
              <InputLabel id="notas-periodo-label">Periodo escolar</InputLabel>
              <Select
                labelId="notas-periodo-label"
                label="Periodo escolar"
                value={periodo.id}
                onChange={handlePeriodoChange}
              >
                {periodos.map((p) => {
                  const meta = ESTADO_PERIODO_META[p.estado] ?? { label: p.estado };
                  return (
                    <MenuItem key={p.id} value={p.id}>
                      {p.nombre} ({meta.label})
                    </MenuItem>
                  );
                })}
              </Select>
            </FormControl>

            {lapsos.length > 0 && (
              <FormControl size="small" sx={{ minWidth: { xs: "100%", md: 205 } }}>
                <InputLabel id="notas-lapso-label">Lapso</InputLabel>
                <Select
                  labelId="notas-lapso-label"
                  label="Lapso"
                  value={lapsoSeleccionado?.id ?? ""}
                  onChange={handleLapsoChange}
                >
                  {lapsos.map((l) => {
                    const meta = ESTADO_LAPSO_META[l.estado] ?? { label: l.estado };
                    return (
                      <MenuItem key={l.id} value={l.id}>
                        {l.nombre} ({meta.label})
                      </MenuItem>
                    );
                  })}
                </Select>
              </FormControl>
            )}

            {planesDisponibles.length > 1 && (
              <FormControl size="small" sx={{ minWidth: { xs: "100%", md: 190 } }}>
                <InputLabel id="notas-plan-label">Plan de estudio</InputLabel>
                <Select
                  labelId="notas-plan-label"
                  label="Plan de estudio"
                  value={planFilter}
                  onChange={(e) => setPlanFilter(e.target.value)}
                >
                  <MenuItem value="">Todos los planes</MenuItem>
                  {planesDisponibles.map((plan) => (
                    <MenuItem key={plan} value={plan}>
                      {plan}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            {secciones.length > 1 && (
              <TextField
                size="small"
                placeholder="Buscar sección, materia o profesor…"
                aria-label="Buscar sección o materia"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{ flex: 1, minWidth: { xs: "100%", md: 220 } }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchOutlinedIcon fontSize="small" color="action" />
                      </InputAdornment>
                    ),
                    endAdornment: search ? (
                      <InputAdornment position="end">
                        <IconButton size="small" aria-label="Limpiar búsqueda" onClick={() => setSearch("")}>
                          <CloseIcon fontSize="small" />
                        </IconButton>
                      </InputAdornment>
                    ) : null,
                  },
                }}
              />
            )}

            {hasLocalFilters && (
              <Button
                size="small"
                variant="text"
                startIcon={<FilterAltOffOutlinedIcon fontSize="small" />}
                onClick={() => {
                  setPlanFilter("");
                  setSearch("");
                }}
                sx={{ alignSelf: { xs: "flex-start", md: "center" }, whiteSpace: "nowrap" }}
              >
                Limpiar filtros
              </Button>
            )}
          </Stack>

          {banner && <Alert severity={banner.severity}>{banner.text}</Alert>}

          {secciones.length === 0 ? (
            <EmptyState
              icon={GradingOutlinedIcon}
              title="Sin secciones disponibles"
              text="No hay secciones con materias asignadas para mostrar en este periodo escolar."
            />
          ) : filteredSecciones.length === 0 ? (
            <EmptyState
              icon={GradingOutlinedIcon}
              title="Sin coincidencias"
              text="Ninguna sección o materia coincide con los filtros aplicados."
            />
          ) : (
            <Stack spacing={2}>
              {filteredSecciones.map((sec) => (
                <NotasSeccionCard
                  key={sec.id}
                  seccion={sec}
                  lapso={lapsoSeleccionado}
                  canEdit={canEditLapso}
                />
              ))}
            </Stack>
          )}
        </Stack>
      )}
    </Box>
  );
}
