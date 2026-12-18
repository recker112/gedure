/**
 * MUI
 */
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import LoadError from "../../../components/ui/LoadError";
import SectionLabel from "../../../components/ui/SectionLabel";
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Module
 */
import { useGetPlantelQuery } from "../documentosApi";
import PlantelEscudoCard from "./PlantelEscudoCard";
import PlantelForm from "./PlantelForm";

/**
 * Pantalla de configuración institucional del plantel (`/gedure/documentos/plantel`):
 * permite editar la identidad, ubicación, autoridades firmantes y escudo que se
 * incluyen en boletas PDF y documentos oficiales del MPPE.
 */
export default function PlantelPage() {
  useTitleHook("Datos del plantel");

  const { data: plantel, isLoading, isError, refetch } = useGetPlantelQuery();

  return (
    <Box>
      <Box>
        <SectionLabel sx={{ mb: 0.5 }}>Administración · Documentos</SectionLabel>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
          Datos del plantel
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Estos datos y el escudo institucional se muestran en las boletas PDF y en los documentos oficiales del MPPE.
        </Typography>
      </Box>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      {isLoading ? (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 340px" },
            gap: 3,
            alignItems: "start",
          }}
        >
          <Stack spacing={3}>
            <Skeleton variant="rounded" height={220} />
            <Skeleton variant="rounded" height={280} />
            <Skeleton variant="rounded" height={180} />
          </Stack>
          <Skeleton variant="rounded" height={340} />
        </Box>
      ) : isError || !plantel ? (
        <LoadError title="No se pudieron cargar los datos del plantel" onRetry={refetch} />
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 340px" },
            gap: 3,
            alignItems: "start",
          }}
        >
          <PlantelForm plantel={plantel} />
          <PlantelEscudoCard plantel={plantel} />
        </Box>
      )}
    </Box>
  );
}
