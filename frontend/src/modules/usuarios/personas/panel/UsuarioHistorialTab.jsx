/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";

/**
 * Components
 */
import EmptyState from "../../../../components/ui/EmptyState";
import LoadError from "../../../../components/ui/LoadError";

/**
 * Module
 */
import { useGetActividadInfiniteQuery } from "../../usuariosApi";
import { TIPO_ACTIVIDAD_OPTIONS, formatDateTime } from "../../permisos/permissionLabels";

/**
 * Pestaña Historial de la ficha: bitácora por cursor filtrable por tipo.
 */
export default function UsuarioHistorialTab({ usuarioId }) {
  const [tipo, setTipo] = useState("");
  const {
    data,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useGetActividadInfiniteQuery({ id: usuarioId, tipo });

  const items = (data?.pages ?? []).flatMap((page) => page.items);

  return (
    <Stack spacing={2}>
      <FormControl size="small" fullWidth>
        <InputLabel id="usuario-historial-tipo-label">Tipo de evento</InputLabel>
        <Select
          labelId="usuario-historial-tipo-label"
          label="Tipo de evento"
          value={tipo}
          onChange={(event) => setTipo(event.target.value)}
        >
          {TIPO_ACTIVIDAD_OPTIONS.map((option) => (
            <MenuItem key={option.value || "all"} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      {isLoading ? (
        <Stack spacing={1.5}>
          {[0, 1, 2, 3].map((idx) => (
            <Box key={idx} sx={{ py: 1 }}>
              <Skeleton width="72%" height={20} />
              <Skeleton width="45%" height={16} />
            </Box>
          ))}
        </Stack>
      ) : isError ? (
        <LoadError
          dense
          title="No se pudo cargar el historial"
          text="Ocurrió un problema al consultar la bitácora de esta cuenta."
          onRetry={refetch}
        />
      ) : items.length === 0 ? (
        <EmptyState
          dense
          icon={HistoryOutlinedIcon}
          title="Sin eventos registrados"
          text={tipo ? "No hay movimientos de este tipo en la bitácora." : "Todavía no hay actividad registrada para esta cuenta."}
        />
      ) : (
        <>
          <Stack divider={<Divider />}>
            {items.map((entry) => (
              <Box key={entry.id} sx={{ py: 1.5 }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {entry.titulo}
                </Typography>
                <Typography variant="caption" color="textSecondary" component="p" sx={{ mt: 0.25 }}>
                  {entry.actor?.name ? `Por ${entry.actor.name}` : "Sistema"} · {formatDateTime(entry.created_at)}
                </Typography>
              </Box>
            ))}
          </Stack>

          {hasNextPage && (
            <Button
              variant="outlined"
              size="small"
              disabled={isFetchingNextPage}
              onClick={() => fetchNextPage()}
              sx={{ alignSelf: "center" }}
            >
              {isFetchingNextPage ? "Cargando…" : "Cargar más"}
            </Button>
          )}
        </>
      )}
    </Stack>
  );
}
