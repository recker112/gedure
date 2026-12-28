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
import ConceptosSection from "./ConceptosSection";
import CuentasBancariasSection from "./CuentasBancariasSection";
import PoliticaFinanzasSection from "./PoliticaFinanzasSection";
import TasaBcvSection from "./TasaBcvSection";

const TABS_CONFIG = [
  { value: "bcv", label: "Tasa del BCV", permission: "finanzas.tasa.update" },
  { value: "politica", label: "Política y generación mensual", permission: "finanzas.configuracion.update" },
  { value: "conceptos", label: "Conceptos y tarifas", permission: "finanzas.concepto.update" },
  { value: "cuentas", label: "Cuentas bancarias", permission: "finanzas.configuracion.update" },
];

/**
 * Pantalla Configuración y BCV (`/gedure/finanzas/configuracion`):
 * agrupa tasa oficial del BCV, política de mora / generación automática mensual
 * y catálogo de conceptos y tarifas.
 */
export default function FinanzasConfigPage() {
  useTitleHook("Configuración y BCV");
  const can = useCanAccess();
  const [searchParams, setSearchParams] = useSearchParams();

  const availableTabs = TABS_CONFIG.filter((t) => can({ permission: t.permission }));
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
          Configuración y BCV
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Administra la tasa oficial del BCV, las reglas de morosidad, la emisión automática mensual y las tarifas del plantel.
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

          {activeTab === "bcv" && <TasaBcvSection />}
          {activeTab === "politica" && <PoliticaFinanzasSection />}
          {activeTab === "conceptos" && <ConceptosSection />}
          {activeTab === "cuentas" && <CuentasBancariasSection />}
        </>
      )}
    </Box>
  );
}
