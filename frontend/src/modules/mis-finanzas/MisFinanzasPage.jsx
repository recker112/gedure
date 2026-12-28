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
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";

/**
 * Components
 */
import LoadError from "../../components/ui/LoadError";
import SectionLabel from "../../components/ui/SectionLabel";
import { useCanAccess } from "../../hooks/auth/useCanAccess";
import useTitleHook from "../../hooks/utils/useTitleHook";

/**
 * Module
 */
import { useGetMiResumenFinanzasQuery } from "./misFinanzasApi";
import MisDeudasSection from "./MisDeudasSection";
import MisFinanzasResumenBar from "./MisFinanzasResumenBar";
import MisMovimientosSection from "./MisMovimientosSection";
import MisPagosSection from "./MisPagosSection";
import ReportarPagoPanel from "./ReportarPagoPanel";

/**
 * Portal financiero de autoservicio para representantes (`/gedure/mis-finanzas`).
 */
export default function MisFinanzasPage() {
  useTitleHook("Mis finanzas");
  const can = useCanAccess();
  const canReportarPago = can({ permission: "mis-finanzas.pago.create" });
  const [searchParams, setSearchParams] = useSearchParams();
  const [reportarPanel, setReportarPanel] = useState({ open: false, openKey: 0 });
  const { data: resumen, isLoading, isError, error, refetch } = useGetMiResumenFinanzasQuery();

  const requestedTab = searchParams.get("tab");
  const activeTab =
    requestedTab === "movimientos" ? "movimientos" : requestedTab === "pagos" ? "pagos" : "deudas";

  const handleTabChange = (_e, nextTab) => {
    const next = new URLSearchParams(searchParams);
    if (nextTab === "deudas") next.delete("tab");
    else next.set("tab", nextTab);
    setSearchParams(next, { replace: true });
  };

  const openReportarPanel = () => {
    setReportarPanel((prev) => ({ open: true, openKey: prev.openKey + 1 }));
  };

  const handleReported = () => {
    if (activeTab !== "pagos") handleTabChange(null, "pagos");
  };

  return (
    <Box>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ justifyContent: "space-between", alignItems: { sm: "flex-end" } }}
      >
        <Box sx={{ minWidth: 0 }}>
          <SectionLabel sx={{ mb: 0.5 }}>Representante · Mis finanzas</SectionLabel>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
            Mis finanzas
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
            Consulta tu crédito escolar, reporta pagos, paga mensualidades con tu monedero y revisa el respaldo de cada recarga.
          </Typography>
        </Box>

        {canReportarPago && (
          <Button
            variant="contained"
            data-tour="mis-finanzas-reportar"
            startIcon={<AddOutlinedIcon />}
            onClick={openReportarPanel}
            sx={{ alignSelf: { xs: "stretch", sm: "flex-end" }, flexShrink: 0 }}
          >
            Reportar pago
          </Button>
        )}
      </Stack>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      {isLoading && <Skeleton variant="rounded" height={140} sx={{ mb: 3 }} />}
      {isError && <LoadError error={error} onRetry={refetch} />}
      {!isLoading && !isError && (
        <>
          <Box data-tour="mis-finanzas-resumen">
            <MisFinanzasResumenBar resumen={resumen} />
          </Box>

          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            data-tour="mis-finanzas-tabs"
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            sx={{ mb: 3, borderBottom: 1, borderColor: "divider" }}
          >
            <Tab label="Deudas" value="deudas" />
            <Tab label="Pagos" value="pagos" />
            <Tab label="Monedero y movimientos" value="movimientos" />
          </Tabs>

          {activeTab === "deudas" && <MisDeudasSection resumen={resumen} />}
          {activeTab === "pagos" && (
            <MisPagosSection canCreate={canReportarPago} onReportarPago={openReportarPanel} />
          )}
          {activeTab === "movimientos" && <MisMovimientosSection resumen={resumen} />}
        </>
      )}

      {canReportarPago && (
        <ReportarPagoPanel
          open={reportarPanel.open}
          openKey={reportarPanel.openKey}
          resumen={resumen}
          onClose={() => setReportarPanel((prev) => ({ ...prev, open: false }))}
          onReported={handleReported}
        />
      )}
    </Box>
  );
}
