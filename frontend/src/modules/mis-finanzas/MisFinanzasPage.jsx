/**
 * React
 */
import { useSearchParams } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import LoadError from "../../components/ui/LoadError";
import SectionLabel from "../../components/ui/SectionLabel";
import useTitleHook from "../../hooks/utils/useTitleHook";

/**
 * Module
 */
import { useGetMiResumenFinanzasQuery } from "./misFinanzasApi";
import MisDeudasSection from "./MisDeudasSection";
import MisFinanzasResumenBar from "./MisFinanzasResumenBar";
import MisMovimientosSection from "./MisMovimientosSection";

/**
 * Portal financiero de autoservicio para representantes (`/gedure/mis-finanzas`).
 */
export default function MisFinanzasPage() {
  useTitleHook("Mis finanzas");
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: resumen, isLoading, isError, error, refetch } = useGetMiResumenFinanzasQuery();

  const requestedTab = searchParams.get("tab");
  const activeTab = requestedTab === "movimientos" ? "movimientos" : "deudas";

  const handleTabChange = (_e, nextTab) => {
    const next = new URLSearchParams(searchParams);
    if (nextTab === "deudas") next.delete("tab");
    else next.set("tab", nextTab);
    setSearchParams(next, { replace: true });
  };

  return (
    <Box>
      <Box>
        <SectionLabel sx={{ mb: 0.5 }}>Representante · Mis finanzas</SectionLabel>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
          Mis finanzas
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Consulta tu crédito escolar, paga mensualidades con tu monedero y revisa el respaldo de cada recarga.
        </Typography>
      </Box>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      {isLoading && <Skeleton variant="rounded" height={140} sx={{ mb: 3 }} />}
      {isError && <LoadError error={error} onRetry={refetch} />}
      {!isLoading && !isError && (
        <>
          <MisFinanzasResumenBar resumen={resumen} />

          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            sx={{ mb: 3, borderBottom: 1, borderColor: "divider" }}
          >
            <Tab label="Deudas" value="deudas" />
            <Tab label="Monedero y movimientos" value="movimientos" />
          </Tabs>

          {activeTab === "deudas" && <MisDeudasSection resumen={resumen} />}
          {activeTab === "movimientos" && <MisMovimientosSection resumen={resumen} />}
        </>
      )}
    </Box>
  );
}
