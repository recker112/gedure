/**
 * React Router
 */
import { useSearchParams } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import SectionLabel from "../../../components/ui/SectionLabel";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Module
 */
import ConciliacionTab from "./ConciliacionTab";
import MovimientosBancariosTab from "./MovimientosBancariosTab";
import PagosReportadosTab from "./PagosReportadosTab";

const TABS = [
  { value: "pagos", label: "Pagos reportados", anyOf: ["finanzas.pago.show", "finanzas.pago.verificar"] },
  { value: "conciliacion", label: "Conciliación bancaria", anyOf: ["finanzas.pago.show", "finanzas.conciliacion.create"] },
  { value: "movimientos", label: "Movimientos bancarios", anyOf: ["finanzas.pago.show"] },
];

/**
 * Pantalla Pagos y conciliación (`/gedure/finanzas/pagos`):
 * revisión de pagos reportados, carga y conciliación automática de estados de
 * cuenta y control de movimientos bancarios importados.
 */
export default function PagosYConciliacionPage() {
  useTitleHook("Pagos y conciliación");
  const can = useCanAccess();
  const [searchParams, setSearchParams] = useSearchParams();

  const availableTabs = TABS.filter((t) => can({ anyOf: t.anyOf }));
  const requested = searchParams.get("tab");
  const activeTab = availableTabs.some((t) => t.value === requested)
    ? requested
    : availableTabs[0]?.value ?? "";

  const handleTabChange = (_e, nextTab) => {
    const next = new URLSearchParams(searchParams);
    if (nextTab === availableTabs[0]?.value) next.delete("tab");
    else next.set("tab", nextTab);
    setSearchParams(next, { replace: true });
  };

  return (
    <Box>
      <Box>
        <SectionLabel sx={{ mb: 0.5 }}>Administración · Finanzas</SectionLabel>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
          Pagos y conciliación
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Revisa los pagos reportados, carga estados de cuenta bancarios y concilia abonos automáticamente al monedero.
        </Typography>
      </Box>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      {availableTabs.length > 0 && (
        <>
          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            sx={{ mb: 3, borderBottom: 1, borderColor: "divider" }}
          >
            {availableTabs.map((t) => (
              <Tab key={t.value} label={t.label} value={t.value} />
            ))}
          </Tabs>

          {activeTab === "pagos" && <PagosReportadosTab />}
          {activeTab === "conciliacion" && <ConciliacionTab />}
          {activeTab === "movimientos" && <MovimientosBancariosTab />}
        </>
      )}
    </Box>
  );
}
