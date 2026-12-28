import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import { notify } from "../../../components/notify/notify";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import SectionLabel from "../../../components/ui/SectionLabel";
import { downloadBlob, openBlobInNewTab } from "../../../components/utils/downloadBlob";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";
import { useGetPeriodosQuery, useGetSeccionesQuery } from "../../academico/academicoApi";
import {
  useDescargarBoletaPdfMutation,
  useDescargarBoletasZipMutation,
  useDespublicarBoletaMutation,
  useDespublicarBoletasPeriodoMutation,
  useDespublicarBoletasSeccionMutation,
  useEncolarLoteSeccionMutation,
  useEncolarLotesPeriodoMutation,
  useGenerarBoletaIndividualMutation,
  useGetBoletasSeccionQuery,
  usePublicarBoletaMutation,
  usePublicarBoletasPeriodoMutation,
  usePublicarBoletasSeccionMutation,
} from "../documentosApi";
import BoletaLoteBanner from "./BoletaLoteBanner";
import BoletaLoteDialog from "./BoletaLoteDialog";
import BoletasResumen from "./BoletasResumen";
import BoletasTable from "./BoletasTable";
import BoletasToolbar from "./BoletasToolbar";

const slugify = (val) =>
  String(val ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export default function BoletasPage() {
  useTitleHook("Boletas");
  const [searchParams, setSearchParams] = useSearchParams();
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [loteDialog, setLoteDialog] = useState({ open: false, openKey: 0, mode: "seccion", fila: null });
  const [confirmState, setConfirmState] = useState({ open: false, action: null });
  const [busyId, setBusyId] = useState(null);

  const can = useCanAccess();
  const canGenerar = can({ permission: "documentos.boleta.generar" });
  const canPublicar = can({ permission: "documentos.boleta.publicar" });
  const canZip = can({ permission: ["documentos.boleta.show", "documentos.boleta.generar"] });
  const canPeriodos = can({ permission: "academico.periodo.show" });
  const canSecciones = can({ permission: "academico.seccion.show" });

  const paramPeriodo = Number.parseInt(searchParams.get("periodo_id") ?? "", 10) || null;
  const paramSeccion = Number.parseInt(searchParams.get("seccion_id") ?? "", 10) || null;

  const { data: periodos = [] } = useGetPeriodosQuery(undefined, { skip: !canPeriodos });
  const defaultPeriodoId = periodos.find((p) => p.estado === "activo")?.id ?? periodos[0]?.id ?? null;
  const queryPeriodoId = canPeriodos ? (paramPeriodo ?? defaultPeriodoId) : paramPeriodo;

  const { data: secciones = [], isLoading: loadingSecciones } = useGetSeccionesQuery(
    queryPeriodoId ? { periodo_escolar_id: queryPeriodoId } : {},
    { skip: !canSecciones },
  );

  const periodosDisponibles = canPeriodos
    ? periodos
    : Array.from(
        new Map(
          secciones.filter((s) => s.periodo_escolar).map((s) => [s.periodo_escolar.id, s.periodo_escolar]),
        ).values(),
      );

  const effectivePeriodoId = queryPeriodoId ?? periodosDisponibles[0]?.id ?? null;
  const selectedPeriodo = periodosDisponibles.find((p) => p.id === effectivePeriodoId) ?? null;

  const paramMatchesList = !canSecciones || secciones.some((s) => s.id === paramSeccion);
  const effectiveSeccionId =
    paramSeccion && paramMatchesList ? paramSeccion : (secciones[0]?.id ?? null);

  const { data, isLoading, isError, error, refetch } = useGetBoletasSeccionQuery(effectiveSeccionId, {
    skip: !effectiveSeccionId,
  });

  const [encolarSeccion, { isLoading: encolandoSec }] = useEncolarLoteSeccionMutation();
  const [encolarPeriodo, { isLoading: encolandoPer }] = useEncolarLotesPeriodoMutation();
  const [generarIndividual, { isLoading: generandoInd }] = useGenerarBoletaIndividualMutation();
  const [publicarSeccion, { isLoading: pubSec }] = usePublicarBoletasSeccionMutation();
  const [despublicarSeccion, { isLoading: despubSec }] = useDespublicarBoletasSeccionMutation();
  const [publicarPeriodo, { isLoading: pubPer }] = usePublicarBoletasPeriodoMutation();
  const [despublicarPeriodo, { isLoading: despubPer }] = useDespublicarBoletasPeriodoMutation();
  const [publicarUno] = usePublicarBoletaMutation();
  const [despublicarUno] = useDespublicarBoletaMutation();
  const [descargarPdf] = useDescargarBoletaPdfMutation();
  const [descargarZip, { isLoading: zipLoading }] = useDescargarBoletasZipMutation();

  const updateParams = (patch) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === undefined || v === "") next.delete(k);
      else next.set(k, String(v));
    }
    setSearchParams(next, { replace: true });
  };

  const handleLoteSubmit = async (payload, setError) => {
    let res;
    if (loteDialog.mode === "periodo" && effectivePeriodoId) {
      res = await encolarPeriodo({ periodoId: effectivePeriodoId, ...payload, setError });
    } else if (loteDialog.mode === "individual" && loteDialog.fila) {
      res = await generarIndividual({
        inscripcionId: loteDialog.fila.inscripcion_id,
        seccionId: effectiveSeccionId,
        lapso_hasta: payload.lapso_hasta,
        observacion: payload.observacion,
        setError,
      });
    } else if (effectiveSeccionId) {
      res = await encolarSeccion({ seccionId: effectiveSeccionId, ...payload, setError });
    }
    if (res && !res.error) setLoteDialog((prev) => ({ ...prev, open: false }));
  };

  const handleConfirm = async () => {
    const action = confirmState.action;
    let res;
    if (action === "pub-sec") res = await publicarSeccion(effectiveSeccionId);
    else if (action === "despub-sec") res = await despublicarSeccion(effectiveSeccionId);
    else if (action === "pub-per") res = await publicarPeriodo(effectivePeriodoId);
    else if (action === "despub-per") res = await despublicarPeriodo(effectivePeriodoId);
    if (res && !res.error) setConfirmState((prev) => ({ ...prev, open: false }));
  };

  const handleRowPublish = async (boleta, publish) => {
    setBusyId(boleta.id);
    try {
      await (publish ? publicarUno : despublicarUno)({
        boletaId: boleta.id,
        seccionId: effectiveSeccionId,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handlePdf = async (boleta, estudiante, inline) => {
    setBusyId(boleta.id);
    try {
      const blob = await descargarPdf({ boletaId: boleta.id, inline }).unwrap();
      const name = `boleta-${slugify(estudiante.cedula)}-${slugify(estudiante.apellidos)}.pdf`;
      if (inline) openBlobInNewTab(blob, name);
      else if (downloadBlob(blob, name)) notify.success("Boleta descargada.");
    } catch {
      // Ya notificado por el endpoint.
    } finally {
      setBusyId(null);
    }
  };

  const handleZip = async () => {
    if (!effectiveSeccionId || !data?.seccion) return;
    try {
      const blob = await descargarZip(effectiveSeccionId).unwrap();
      const name = `boletas-${slugify(data.seccion.grado)}-${slugify(data.seccion.letra)}.zip`;
      if (downloadBlob(blob, name)) notify.success("ZIP de boletas descargado.");
    } catch {
      // Ya notificado por el endpoint.
    }
  };

  const forbidden = isError && error?.status === 403;
  const showPeriodMenu = Boolean(effectivePeriodoId && (canGenerar || canPublicar));
  const confirmMap = {
    "pub-sec": { title: "Publicar boletas de la sección", text: "Las boletas generadas quedarán visibles para los representantes.", label: "Publicar", color: "primary" },
    "despub-sec": { title: "Despublicar boletas de la sección", text: "Las boletas volverán a borrador y dejarán de verse en Mis estudiantes.", label: "Despublicar", color: "warning" },
    "pub-per": { title: "Publicar boletas del periodo", text: "Todas las boletas generadas del periodo quedarán visibles para los representantes.", label: "Publicar todo", color: "primary" },
    "despub-per": { title: "Despublicar boletas del periodo", text: "Todas las boletas publicadas del periodo volverán a borrador.", label: "Despublicar todo", color: "warning" },
  };
  const activeConfirm = confirmMap[confirmState.action] ?? confirmMap["pub-sec"];

  return (
    <Box>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ alignItems: { sm: "flex-end" }, justifyContent: "space-between" }}
      >
        <Box>
          <SectionLabel sx={{ mb: 0.5 }}>Administración · Documentos</SectionLabel>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
            Boletas
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
            Genera en cola las boletas acumulativas en PDF, publícalas para los representantes y descarga el ZIP por sección.
          </Typography>
        </Box>

        {showPeriodMenu && (
          <Box data-tour="boletas-acciones" sx={{ alignSelf: { xs: "flex-start", sm: "flex-end" }, flexShrink: 0 }}>
            <Button
              variant="outlined"
              size="small"
              endIcon={<KeyboardArrowDownIcon />}
              onClick={(e) => setMenuAnchor(e.currentTarget)}
            >
              Acciones del periodo
            </Button>
            <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
              {canGenerar && (
                <MenuItem
                  onClick={() => {
                    setMenuAnchor(null);
                    setLoteDialog((prev) => ({ open: true, openKey: prev.openKey + 1, mode: "periodo", fila: null }));
                  }}
                >
                  Generar boletas del periodo
                </MenuItem>
              )}
              {canPublicar && (
                <MenuItem
                  onClick={() => {
                    setMenuAnchor(null);
                    setConfirmState({ open: true, action: "pub-per" });
                  }}
                >
                  Publicar boletas del periodo
                </MenuItem>
              )}
              {canPublicar && (
                <MenuItem
                  onClick={() => {
                    setMenuAnchor(null);
                    setConfirmState({ open: true, action: "despub-per" });
                  }}
                >
                  Despublicar boletas del periodo
                </MenuItem>
              )}
            </Menu>
          </Box>
        )}
      </Stack>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <Stack spacing={3}>
        {(periodosDisponibles.length > 0 || secciones.length > 0) && (
          <Box data-tour="boletas-filtros">
            <BoletasToolbar
              periodos={periodosDisponibles}
              periodoId={effectivePeriodoId}
              secciones={secciones}
              seccionId={effectiveSeccionId}
              onPeriodoChange={(nextId) => updateParams({ periodo_id: nextId, seccion_id: null })}
              onSeccionChange={(nextId) => updateParams({ periodo_id: effectivePeriodoId, seccion_id: nextId })}
            />
          </Box>
        )}

        {(loadingSecciones || isLoading) && (
          <Stack spacing={2}>
            <Skeleton variant="rounded" height={88} />
            <Skeleton variant="rounded" height={280} />
          </Stack>
        )}

        {!loadingSecciones && !isLoading && forbidden && (
          <EmptyState
            icon={LockOutlinedIcon}
            title="Sin acceso a las boletas de esta sección"
            text="Como profesor solo puedes consultar las boletas de las secciones donde eres docente guía."
          />
        )}

        {!loadingSecciones && !isLoading && !forbidden && !effectiveSeccionId && (
          <EmptyState
            icon={PictureAsPdfOutlinedIcon}
            title="No hay secciones disponibles"
            text="Selecciona un periodo escolar con secciones activas para gestionar sus boletas."
          />
        )}

        {!loadingSecciones && !isLoading && !forbidden && effectiveSeccionId && (isError || !data) && (
          <LoadError title="No se pudieron cargar las boletas de la sección" onRetry={refetch} />
        )}

        {!loadingSecciones && !isLoading && !forbidden && data && (
          <>
            <BoletaLoteBanner loteInicial={data.lote_activo} onFinished={refetch} />

            <BoletasResumen
              resumen={data.resumen}
              loteEnCurso={Boolean(data.lote_activo?.en_curso)}
              canGenerar={canGenerar}
              canPublicar={canPublicar}
              canZip={canZip}
              zipLoading={zipLoading}
              onGenerarLote={() =>
                setLoteDialog((prev) => ({ open: true, openKey: prev.openKey + 1, mode: "seccion", fila: null }))
              }
              onPublicarSeccion={() => setConfirmState({ open: true, action: "pub-sec" })}
              onDespublicarSeccion={() => setConfirmState({ open: true, action: "despub-sec" })}
              onDescargarZip={handleZip}
            />

            {(data.estudiantes ?? []).length === 0 ? (
              <EmptyState
                icon={PictureAsPdfOutlinedIcon}
                title="Sin estudiantes inscritos"
                text="Esta sección no tiene estudiantes activos inscritos para generar boletas."
              />
            ) : (
              <BoletasTable
                filas={data.estudiantes}
                canGenerar={canGenerar}
                canPublicar={canPublicar}
                busyId={busyId}
                onGenerar={(fila) =>
                  setLoteDialog((prev) => ({ open: true, openKey: prev.openKey + 1, mode: "individual", fila }))
                }
                onPublicar={(boleta) => handleRowPublish(boleta, true)}
                onDespublicar={(boleta) => handleRowPublish(boleta, false)}
                onVerPdf={(boleta, estudiante) => handlePdf(boleta, estudiante, true)}
                onDescargarPdf={(boleta, estudiante) => handlePdf(boleta, estudiante, false)}
              />
            )}
          </>
        )}
      </Stack>

      <BoletaLoteDialog
        openKey={loteDialog.openKey}
        open={loteDialog.open}
        mode={loteDialog.mode}
        seccion={data?.seccion}
        periodo={selectedPeriodo}
        estudiante={loteDialog.fila?.estudiante}
        lapsoSugerido={data?.lapso_sugerido ?? 1}
        canPublicar={canPublicar}
        loading={encolandoSec || encolandoPer || generandoInd}
        onSubmit={handleLoteSubmit}
        onClose={() => setLoteDialog((prev) => ({ ...prev, open: false }))}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={activeConfirm.title}
        text={activeConfirm.text}
        confirmLabel={activeConfirm.label}
        color={activeConfirm.color}
        loading={pubSec || despubSec || pubPer || despubPer}
        onConfirm={handleConfirm}
        onClose={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />
    </Box>
  );
}
