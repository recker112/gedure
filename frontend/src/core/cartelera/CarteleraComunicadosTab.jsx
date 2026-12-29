import { useState } from "react";

import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import EmptyState from "../../components/ui/EmptyState";
import LoadError from "../../components/ui/LoadError";
import PaginationBar from "../../components/ui/PaginationBar";
import { formatDateTime } from "../../components/utils/dates";
import { useGetCarteleraComunicadosQuery } from "../../modules/comunicacion/api/comunicacionApi";
import { PRIORIDAD_COMUNICADO_META } from "../../modules/comunicacion/comunicacionLabels";

/**
 * Pestaña de comunicados dentro de Cartelera.
 */
export default function CarteleraComunicadosTab({ onSelect }) {
  const [searchCom, setSearchCom] = useState("");
  const [soloNoLeidos, setSoloNoLeidos] = useState(false);
  const [pageCom, setPageCom] = useState(1);

  const comQuery = useGetCarteleraComunicadosQuery({
    page: pageCom,
    per_page: 12,
    search: searchCom.trim(),
    ...(soloNoLeidos ? { solo_no_leidos: 1 } : {}),
  });

  const comunicados = comQuery.data?.data ?? [];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
        <TextField
          size="small"
          label="Buscar comunicado"
          value={searchCom}
          onChange={(e) => {
            setSearchCom(e.target.value);
            setPageCom(1);
          }}
          sx={{ flex: 1 }}
        />
        <FormControlLabel
          control={
            <Switch
              checked={soloNoLeidos}
              onChange={(e) => {
                setSoloNoLeidos(e.target.checked);
                setPageCom(1);
              }}
            />
          }
          label="Solo no leídos"
        />
      </Stack>

      {comQuery.isLoading ? (
        <Stack spacing={1.25}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={74} variant="rounded" />
          ))}
        </Stack>
      ) : comQuery.isError ? (
        <LoadError message="No pudimos cargar tus comunicados." onRetry={comQuery.refetch} />
      ) : comunicados.length === 0 ? (
        <EmptyState title="No tienes comunicados" text="Los avisos oficiales dirigidos a tu cuenta aparecerán aquí." />
      ) : (
        <>
          <Stack spacing={1.25}>
            {comunicados.map((item) => {
              const pMeta = PRIORIDAD_COMUNICADO_META[item.prioridad] ?? { label: item.prioridad, color: "default" };
              const unread = !item.leido_at;
              return (
                <Box
                  key={item.id}
                  component="button"
                  type="button"
                  onClick={() => onSelect(item.id)}
                  sx={{
                    width: "100%",
                    textAlign: "left",
                    p: 2,
                    color: "text.primary",
                    fontFamily: "inherit",
                    border: 1,
                    borderColor: unread ? "primary.main" : "divider",
                    borderLeft: unread ? 4 : 1,
                    borderLeftColor: unread ? "primary.main" : "divider",
                    borderRadius: 1,
                    bgcolor: "background.surface",
                    cursor: "pointer",
                    transition: "background-color 0.15s ease",
                    "&:hover": { bgcolor: "action.hover" },
                  }}
                >
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1, mb: 0.75 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                      {unread && <Chip size="small" label="Nuevo" color="primary" />}
                      <Chip size="small" label={pMeta.label} color={pMeta.color} variant="outlined" />
                    </Stack>
                    <Typography variant="caption" color="textSecondary">
                      {formatDateTime(item.publicado_at ?? item.created_at)}
                    </Typography>
                  </Stack>
                  <Typography variant="subtitle1" color="textPrimary" sx={{ fontWeight: unread ? 700 : 600, overflowWrap: "anywhere" }}>
                    {item.titulo}
                  </Typography>
                </Box>
              );
            })}
          </Stack>
          {comQuery.data?.meta && (
            <PaginationBar
              meta={comQuery.data.meta}
              page={pageCom}
              perPage={12}
              perPageOptions={[12]}
              noun="comunicados"
              selectId="cartelera-com-per-page"
              onPageChange={setPageCom}
              onPerPageChange={() => {}}
            />
          )}
        </>
      )}
    </Box>
  );
}
