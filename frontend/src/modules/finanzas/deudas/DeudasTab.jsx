/**
 * React
 */
import { useState } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * MUI
 */
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

/**
 * Components
 */
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import { INVALID_DATE } from "../../../components/utils/dayjs";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

/**
 * Module
 */
import { useGetDeudasPorEstudianteQuery, useGetDeudasQuery } from "../finanzasApi";
import DeudaDetalleDialog from "./DeudaDetalleDialog";
import DeudasFiltersBar from "./DeudasFiltersBar";
import DeudasPorEstudianteTable from "./DeudasPorEstudianteTable";
import DeudasTable from "./DeudasTable";
import NuevaDeudaDialog from "./NuevaDeudaDialog";

/**
 * Pestaña de listado, vista agrupada por estudiante, filtros y gestión individual de deudas.
 */
export default function DeudasTab({ periodoId, periodos, onPeriodoChange }) {
  const can = useCanAccess();
  const canCreate = can({ permission: "finanzas.deuda.create" });
  const [searchParams, setSearchParams] = useSearchParams();

  const estudianteIdParam = searchParams.get("estudiante_id") ?? "";
  const representanteIdParam = searchParams.get("representante_id") ?? "";
  const loteIdParam = searchParams.get("lote_id") ?? "";
  const loteNombreParam = searchParams.get("lote_nombre") ?? "";

  const [vista, setVista] = useState("lista");
  const [search, setSearch] = useState("");
  const [estado, setEstado] = useState("abiertas");
  const [tipo, setTipo] = useState("");
  const [mes, setMes] = useState("");
  const [soloVencidas, setSoloVencidas] = useState(false);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);

  const [nuevaDlg, setNuevaDlg] = useState({ open: false, openKey: 0 });
  const [detalleDlg, setDetalleDlg] = useState({ open: false, openKey: 0, id: null });

  const queryParams = {
    page,
    per_page: perPage,
    search: search.trim() || undefined,
    estado: estado || undefined,
    tipo: tipo || undefined,
    periodo_escolar_id: periodoId || undefined,
    mes_correspondiente: mes && mes !== INVALID_DATE ? mes : undefined,
    vencidas: soloVencidas ? "true" : undefined,
    estudiante_id: estudianteIdParam || undefined,
    representante_id: representanteIdParam || undefined,
    lote_id: loteIdParam || undefined,
  };

  const listaQuery = useGetDeudasQuery(queryParams, { skip: vista !== "lista" });
  const agrupadaQuery = useGetDeudasPorEstudianteQuery(queryParams, { skip: vista !== "estudiante" });

  const activeQuery = vista === "estudiante" ? agrupadaQuery : listaQuery;
  const items = activeQuery.data?.items ?? [];

  const removeDeepFilters = (keys) => {
    const next = new URLSearchParams(searchParams);
    for (const key of keys) next.delete(key);
    setSearchParams(next, { replace: true });
    setPage(1);
  };

  const handleFiltrarEstudiante = (grupo) => {
    const next = new URLSearchParams(searchParams);
    if (grupo.estudiante?.id) {
      next.set("estudiante_id", String(grupo.estudiante.id));
      next.delete("representante_id");
    } else if (grupo.representante?.id) {
      next.set("representante_id", String(grupo.representante.id));
      next.delete("estudiante_id");
    }
    setSearchParams(next, { replace: true });
    setVista("lista");
    setPage(1);
  };

  const openDetalle = (deuda) => {
    setDetalleDlg((prev) => ({ open: true, openKey: prev.openKey + 1, id: deuda.id }));
  };

  return (
    <Stack spacing={2.5}>
      <DeudasFiltersBar
        search={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        estado={estado}
        onEstadoChange={(val) => { setEstado(val); setPage(1); }}
        tipo={tipo}
        onTipoChange={(val) => { setTipo(val); setPage(1); }}
        periodoId={periodoId}
        periodos={periodos}
        onPeriodoChange={(val) => { onPeriodoChange(val); setPage(1); }}
        mes={mes}
        onMesChange={(val) => { setMes(val); setPage(1); }}
        soloVencidas={soloVencidas}
        onSoloVencidasChange={(val) => { setSoloVencidas(val); setPage(1); }}
        vista={vista}
        onVistaChange={(val) => { setVista(val); setPage(1); }}
        estudianteIdParam={estudianteIdParam}
        representanteIdParam={representanteIdParam}
        loteIdParam={loteIdParam}
        loteNombreParam={loteNombreParam}
        onRemoveFilter={removeDeepFilters}
        canCreate={canCreate}
        onNuevaDeuda={() => setNuevaDlg((prev) => ({ open: true, openKey: prev.openKey + 1 }))}
      />

      {activeQuery.isLoading && <Skeleton variant="rounded" height={240} />}
      {activeQuery.isError && <LoadError error={activeQuery.error} onRetry={activeQuery.refetch} />}
      {!activeQuery.isLoading && !activeQuery.isError && items.length === 0 && (
        <EmptyState
          title="Sin deudas registradas"
          text="Ajusta los filtros o crea una nueva deuda individual para comenzar."
        />
      )}
      {!activeQuery.isLoading && !activeQuery.isError && items.length > 0 && (
        <>
          {vista === "estudiante" ? (
            <DeudasPorEstudianteTable
              items={items}
              onSelectDeuda={openDetalle}
              onFiltrarEstudiante={handleFiltrarEstudiante}
            />
          ) : (
            <DeudasTable items={items} onSelect={openDetalle} />
          )}
          <PaginationBar
            meta={activeQuery.data?.meta}
            page={page}
            perPage={perPage}
            noun={vista === "estudiante" ? "estudiantes" : "deudas"}
            selectId="deudas-per-page"
            onPageChange={setPage}
            onPerPageChange={(next) => { setPerPage(next); setPage(1); }}
          />
        </>
      )}

      <NuevaDeudaDialog
        key={`nueva-${nuevaDlg.openKey}`}
        open={nuevaDlg.open}
        onClose={() => setNuevaDlg((prev) => ({ ...prev, open: false }))}
      />

      <DeudaDetalleDialog
        key={`detalle-${detalleDlg.openKey}`}
        open={detalleDlg.open}
        deudaId={detalleDlg.id}
        onClose={() => setDetalleDlg((prev) => ({ ...prev, open: false }))}
      />
    </Stack>
  );
}
