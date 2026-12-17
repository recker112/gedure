/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import StarBorderIcon from "@mui/icons-material/StarBorder";

/**
 * Components
 */
import ConfirmDialog from "../../../../components/ui/ConfirmDialog";
import MarbeteTag from "../../../../components/ui/MarbeteTag";
import SectionLabel from "../../../../components/ui/SectionLabel";

/**
 * Module
 */
import { useDesvincularRepresentanteMutation, useUpdateVinculoMutation } from "../../usuariosApi";
import { PARENTESCO_LABELS, PARENTESCO_OPTIONS } from "../estudianteLabels";
import VincularRepresentanteForm from "./VincularRepresentanteForm";

/**
 * Pestaña Representantes de la ficha de un estudiante: lista de vínculos con
 * parentesco/principal y alta inmediata con buscador sobre personas con rol
 * `representante`.
 */
export default function RepresentantesTab({ estudiante, canUpdate }) {
  const [confirmUnlink, setConfirmUnlink] = useState(null);

  const [updateVinculo, updateState] = useUpdateVinculoMutation();
  const [desvincular, desvincularState] = useDesvincularRepresentanteMutation();

  const representantes = estudiante.representantes ?? [];
  const linkedIds = new Set(representantes.map((r) => r.id));
  const hasPrincipal = representantes.some((r) => r.principal);
  const busy = updateState.isLoading || desvincularState.isLoading;

  const handleChangeParentesco = async (rep, nextParentesco) => {
    try {
      await updateVinculo({
        estudianteId: estudiante.id,
        userId: rep.id,
        body: { parentesco: nextParentesco },
      }).unwrap();
    } catch {
      // Ya notificado.
    }
  };

  const handleSetPrincipal = async (rep) => {
    try {
      await updateVinculo({
        estudianteId: estudiante.id,
        userId: rep.id,
        body: { principal: true },
      }).unwrap();
    } catch {
      // Ya notificado.
    }
  };

  const handleUnlink = async () => {
    if (!confirmUnlink) return;
    try {
      await desvincular({ estudianteId: estudiante.id, userId: confirmUnlink.id }).unwrap();
      setConfirmUnlink(null);
    } catch {
      // Ya notificado.
    }
  };

  return (
    <Stack spacing={3}>
      {!hasPrincipal && (
        <Alert severity="warning" variant="standard">
          {representantes.length === 0
            ? "Este estudiante aún no tiene representantes vinculados."
            : "Ningún representante está marcado como principal."}
        </Alert>
      )}

      <Box>
        <SectionLabel>Representantes vinculados</SectionLabel>
        {representantes.length === 0 ? (
          <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
            Sin vínculos registrados.
          </Typography>
        ) : (
          <Stack divider={<Divider />} sx={{ borderTop: 1, borderBottom: 1, borderColor: "divider", mt: 1 }}>
            {representantes.map((rep) => (
              <Stack
                key={rep.id}
                direction={{ xs: "column", sm: "row" }}
                spacing={1.5}
                sx={{ py: 1.5, alignItems: { sm: "center" }, justifyContent: "space-between" }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {rep.name}
                    </Typography>
                    {!canUpdate && (
                      <MarbeteTag color="default" variant="soft" holeColor="background.default">
                        {PARENTESCO_LABELS[rep.parentesco] ?? rep.parentesco}
                      </MarbeteTag>
                    )}
                    {rep.principal && (
                      <MarbeteTag color="primary" variant="solid" holeColor="background.default">
                        Principal
                      </MarbeteTag>
                    )}
                  </Stack>
                  <Typography variant="caption" color="textSecondary" component="p" sx={{ fontFamily: "monospace" }}>
                    {rep.username}
                    {rep.telefono ? ` · ${rep.telefono}` : ""}
                  </Typography>
                </Box>

                {canUpdate && (
                  <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexShrink: 0 }}>
                    <Select
                      size="small"
                      value={rep.parentesco}
                      disabled={busy}
                      onChange={(e) => handleChangeParentesco(rep, e.target.value)}
                      slotProps={{ input: { "aria-label": `Parentesco de ${rep.name}` } }}
                      sx={{ minWidth: 120, "& .MuiSelect-select": { py: 0.5, fontSize: 13 } }}
                    >
                      {PARENTESCO_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </MenuItem>
                      ))}
                    </Select>

                    {!rep.principal && (
                      <Tooltip title="Marcar como principal" arrow>
                        <IconButton
                          type="button"
                          size="small"
                          aria-label={`Marcar a ${rep.name} como principal`}
                          disabled={busy}
                          onClick={() => handleSetPrincipal(rep)}
                        >
                          <StarBorderIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}

                    <Tooltip title="Desvincular representante" arrow>
                      <IconButton
                        type="button"
                        size="small"
                        color="error"
                        aria-label={`Desvincular a ${rep.name}`}
                        disabled={busy}
                        onClick={() => setConfirmUnlink(rep)}
                      >
                        <DeleteOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                )}
              </Stack>
            ))}
          </Stack>
        )}
      </Box>

      {canUpdate && (
        <VincularRepresentanteForm estudianteId={estudiante.id} linkedIds={linkedIds} disabled={busy} />
      )}

      <ConfirmDialog
        open={Boolean(confirmUnlink)}
        title="¿Desvincular representante?"
        text={
          confirmUnlink
            ? `${confirmUnlink.name} dejará de figurar como representante de este estudiante.`
            : ""
        }
        confirmLabel="Desvincular"
        color="error"
        loading={desvincularState.isLoading}
        onClose={() => setConfirmUnlink(null)}
        onConfirm={handleUnlink}
      />
    </Stack>
  );
}
