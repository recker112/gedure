/**
 * React
 */
import { useState } from "react";

/**
 * React Router
 */
import { Link as RouterLink } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";

/**
 * Components
 */
import ConfirmDialog from "../../../../components/ui/ConfirmDialog";
import EmptyState from "../../../../components/ui/EmptyState";
import LoadError from "../../../../components/ui/LoadError";
import MarbeteTag from "../../../../components/ui/MarbeteTag";
import SectionLabel from "../../../../components/ui/SectionLabel";
import { useCanAccess } from "../../../../hooks/auth/useCanAccess";

/**
 * Module
 */
import { useDesvincularRepresentanteMutation, useGetEstudiantesDeUsuarioQuery } from "../../usuariosApi";
import { PARENTESCO_LABELS, fullNameOf } from "../../estudiantes/estudianteLabels";
import { isBaja } from "../../userRules";
import VincularEstudianteForm from "./VincularEstudianteForm";

/**
 * Pestaña Estudiantes de la ficha de una persona (`UsuarioPanel`): muestra los
 * estudiantes vinculados y permite vincular o desvincular de forma inmediata
 * (otro recurso, no entra en el borrador compartido).
 */
export default function UsuarioEstudiantesTab({ usuario }) {
  const [confirmUnlink, setConfirmUnlink] = useState(null);

  const can = useCanAccess();
  const canManageVinculos = can({ permission: "usuarios.estudiante.update" }) && !isBaja(usuario);
  const canLink = canManageVinculos && (usuario.roles ?? []).includes("representante");

  const { data: vinculos = [], isLoading, isError, refetch } = useGetEstudiantesDeUsuarioQuery(usuario.id);
  const [desvincular, desvincularState] = useDesvincularRepresentanteMutation();

  const linkedIds = new Set(vinculos.map((v) => v.estudiante?.id));
  const busy = desvincularState.isLoading;

  const handleUnlink = async () => {
    if (!confirmUnlink) return;
    try {
      await desvincular({ estudianteId: confirmUnlink.id, userId: usuario.id }).unwrap();
      setConfirmUnlink(null);
    } catch {
      // Ya notificado.
    }
  };

  if (isLoading) {
    return (
      <Stack spacing={1.5}>
        <Skeleton height={48} />
        <Skeleton height={48} />
      </Stack>
    );
  }

  if (isError) {
    return (
      <LoadError
        dense
        title="No se pudieron cargar los estudiantes vinculados"
        text="Revisa tu conexión e inténtalo de nuevo."
        onRetry={refetch}
      />
    );
  }

  return (
    <Stack spacing={3}>
      <Box>
        <SectionLabel>Estudiantes vinculados</SectionLabel>
        {vinculos.length === 0 ? (
          <EmptyState
            dense
            icon={SchoolOutlinedIcon}
            title="Sin estudiantes vinculados"
            text="Aún no hay estudiantes asociados a este representante."
          />
        ) : (
          <Stack divider={<Divider />} sx={{ borderTop: 1, borderBottom: 1, borderColor: "divider", mt: 1 }}>
            {vinculos.map(({ estudiante, parentesco: rel, principal: isMain }) => {
              const nombre = fullNameOf(estudiante);
              return (
                <Stack
                  key={estudiante.id}
                  direction="row"
                  spacing={1.5}
                  sx={{ py: 1.4, alignItems: "center", justifyContent: "space-between" }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Link
                      component={RouterLink}
                      to={`/gedure/usuarios/estudiantes?id=${estudiante.id}`}
                      underline="hover"
                      variant="body2"
                      sx={{ fontWeight: 600, display: "block" }}
                    >
                      {nombre}
                    </Link>
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", mt: 0.5, flexWrap: "wrap", rowGap: 0.5 }}>
                      <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                        {estudiante.nacionalidad}-{estudiante.cedula}
                      </Typography>
                      <MarbeteTag color="default" variant="soft" holeColor="background.default">
                        {PARENTESCO_LABELS[rel] ?? rel}
                      </MarbeteTag>
                      {isMain && (
                        <MarbeteTag color="primary" variant="solid" holeColor="background.default">
                          Principal
                        </MarbeteTag>
                      )}
                    </Stack>
                  </Box>

                  {canManageVinculos && (
                    <Tooltip title="Desvincular estudiante" arrow>
                      <IconButton
                        type="button"
                        size="small"
                        color="error"
                        aria-label={`Desvincular a ${nombre}`}
                        disabled={busy}
                        onClick={() => setConfirmUnlink(estudiante)}
                      >
                        <DeleteOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </Stack>
              );
            })}
          </Stack>
        )}
      </Box>

      {canLink && <VincularEstudianteForm usuarioId={usuario.id} linkedIds={linkedIds} disabled={busy} />}

      <ConfirmDialog
        open={Boolean(confirmUnlink)}
        title="¿Desvincular estudiante?"
        text={confirmUnlink ? `${fullNameOf(confirmUnlink)} dejará de estar vinculado a ${usuario.name}.` : ""}
        confirmLabel="Desvincular"
        color="error"
        loading={desvincularState.isLoading}
        onClose={() => setConfirmUnlink(null)}
        onConfirm={handleUnlink}
      />
    </Stack>
  );
}
