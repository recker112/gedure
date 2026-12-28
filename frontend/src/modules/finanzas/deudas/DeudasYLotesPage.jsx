/**
 * React
 */
import { useState } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";

/**
 * Components
 */
import SectionLabel from "../../../components/ui/SectionLabel";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Module
 */
import { useGetPeriodosQuery } from "../../academico/academicoApi";
import DeudasTab from "./DeudasTab";
import LoteDeudaDialog from "./LoteDeudaDialog";
import LotesTab from "./LotesTab";
import NuevaDeudaDialog from "./NuevaDeudaDialog";
import ResumenFinanzasBar from "./ResumenFinanzasBar";

/**
 * Pantalla principal Deudas y lotes (`/gedure/finanzas`).
 */
export default function DeudasYLotesPage() {
  useTitleHook("Deudas y lotes");
  const can = useCanAccess();
  const canShow = can({ permission: "finanzas.deuda.show" });
  const canCreate = can({ permission: "finanzas.deuda.create" });
  const canPeriodos = can({ permission: "academico.periodo.show" });

  const [searchParams, setSearchParams] = useSearchParams();
  const [periodoId, setPeriodoId] = useState("");
  const [nuevaDlg, setNuevaDlg] = useState({ open: false, openKey: 0 });
  const [loteDlg, setLoteDlg] = useState({ open: false, openKey: 0 });

  const { data: periodos = [] } = useGetPeriodosQuery(undefined, { skip: !canPeriodos });

  const requestedTab = searchParams.get("tab");
  const activeTab = requestedTab === "lotes" ? "lotes" : "deudas";

  const handleTabChange = (_e, nextTab) => {
    const next = new URLSearchParams(searchParams);
    if (nextTab === "deudas") next.delete("tab");
    else next.set("tab", nextTab);
    setSearchParams(next, { replace: true });
  };

  const defaultPeriodoId =
    periodoId ||
    String(periodos.find((p) => p.estado === "activo")?.id ?? periodos[0]?.id ?? "");

  return (
    <Box>
      <Box>
        <SectionLabel sx={{ mb: 0.5 }}>Administración · Finanzas</SectionLabel>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
          Deudas y lotes
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Gestiona la cartera del plantel, registra abonos de taquilla o monedero y emite lotes masivos.
        </Typography>
      </Box>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      {canShow ? (
        <>
          <Box data-tour="finanzas-resumen">
            <ResumenFinanzasBar periodoId={periodoId} />
          </Box>

          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            data-tour="finanzas-tabs"
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            sx={{ mb: 3, borderBottom: 1, borderColor: "divider" }}
          >
            <Tab label="Deudas" value="deudas" />
            <Tab label="Lotes de deuda" value="lotes" />
          </Tabs>

          {activeTab === "deudas" && (
            <DeudasTab
              periodoId={periodoId}
              periodos={periodos}
              onPeriodoChange={setPeriodoId}
            />
          )}

          {activeTab === "lotes" && (
            <LotesTab
              periodoId={periodoId}
              periodos={periodos}
              defaultPeriodoId={defaultPeriodoId}
              onPeriodoChange={setPeriodoId}
            />
          )}
        </>
      ) : (
        <Box
          sx={{
            p: { xs: 2.5, sm: 3 },
            border: 1,
            borderColor: "divider",
            borderRadius: 1.5,
            bgcolor: "background.surface",
          }}
        >
          <Stack spacing={2}>
            <Typography variant="body1" sx={{ fontWeight: 600 }}>
              Emisión de deudas y lotes
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Tu cuenta tiene permiso para emitir cargos nuevos, pero no para consultar el listado ni el resumen de cartera.
            </Typography>
            {canCreate && (
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => setNuevaDlg((prev) => ({ open: true, openKey: prev.openKey + 1 }))}
                >
                  Nueva deuda
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => setLoteDlg((prev) => ({ open: true, openKey: prev.openKey + 1 }))}
                >
                  Generar lote manual
                </Button>
              </Stack>
            )}
          </Stack>

          <NuevaDeudaDialog
            openKey={nuevaDlg.openKey}
            open={nuevaDlg.open}
            onClose={() => setNuevaDlg((prev) => ({ ...prev, open: false }))}
          />
          <LoteDeudaDialog
            openKey={loteDlg.openKey}
            open={loteDlg.open}
            periodos={periodos}
            defaultPeriodoId={defaultPeriodoId}
            onClose={() => setLoteDlg((prev) => ({ ...prev, open: false }))}
          />
        </Box>
      )}
    </Box>
  );
}
