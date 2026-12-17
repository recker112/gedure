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
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import InputLabel from "@mui/material/InputLabel";
import Link from "@mui/material/Link";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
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
import {
  useDesvincularRepresentanteMutation,
  useGetEstudiantesDeUsuarioQuery,
  useGetEstudiantesQuery,
  useVincularRepresentanteMutation,
} from "../../usuariosApi";
import { PARENTESCO_LABELS, PARENTESCO_OPTIONS, fullNameOf } from "../../estudiantes/estudianteLabels";
import { isBaja } from "../../userRules";

/**
 * Pestaña Estudiantes de la ficha de una persona (`UsuarioPanel`): muestra los
 * estudiantes vinculados y permite vincular o desvincular de forma inmediata
 * (otro recurso, no entra en el borrador compartido).
 */
export default function UsuarioEstudiantesTab({ usuario }) {
  const [searchQ, setSearchQ] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [selectedEst, setSelectedEst] = useState(null);
  const [parentesco, setParentesco] = useState("madre");
  const [principal, setPrincipal] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState(null);

  const can = useCanAccess();
  const canManageVinculos = can({ permission: "usuarios.estudiante.update" }) && !isBaja(usuario);
  const canLink = canManageVinculos && (usuario.roles ?? []).includes("representante");

  const { data: vinculos = [], isLoading, isError, refetch } = useGetEstudiantesDeUsuarioQuery(usuario.id);
  const { data: searchData, isFetching: isSearching } = useGetEstudiantesQuery(
    { q: searchQ.trim() || undefined, estado: "activo", per_page: 10 },
    { skip: !canLink },
  );

  const [vincular, vincularState] = useVincularRepresentanteMutation();
  const [desvincular, desvincularState] = useDesvincularRepresentanteMutation();

  const linkedIds = new Set(vinculos.map((v) => v.estudiante?.id));
  const options = (searchData?.items ?? []).filter((e) => !linkedIds.has(e.id));
  const busy = vincularState.isLoading || desvincularState.isLoading;

  const handleLink = async () => {
    if (!selectedEst) return;
    try {
      await vincular({
        estudianteId: selectedEst.id,
        body: { user_id: usuario.id, parentesco, principal },
      }).unwrap();
      setSelectedEst(null);
      setInputValue("");
      setSearchQ("");
      setPrincipal(false);
    } catch {
      // Ya notificado.
    }
  };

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

      {canLink && (
        <Box sx={{ borderTop: 1, borderColor: "divider", pt: 2.5 }}>
          <SectionLabel>Vincular estudiante</SectionLabel>
          <Stack spacing={2} sx={{ mt: 1.5 }}>
            <Autocomplete
              size="small"
              options={options}
              value={selectedEst}
              inputValue={inputValue}
              loading={isSearching}
              filterOptions={(x) => x}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              getOptionLabel={(opt) => `${fullNameOf(opt)} (${opt.nacionalidad}-${opt.cedula})`}
              noOptionsText="Sin estudiantes disponibles"
              onChange={(_, val) => setSelectedEst(val)}
              onInputChange={(_, val, reason) => {
                setInputValue(val);
                if (reason === "input" || reason === "clear") setSearchQ(val);
              }}
              renderInput={(params) => (
                <TextField {...params} required label="Buscar estudiante" placeholder="Nombre, apellido o cédula…" />
              )}
            />

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
              <FormControl size="small" required sx={{ minWidth: 160 }}>
                <InputLabel id="usuario-vincular-est-parentesco-label">Parentesco</InputLabel>
                <Select
                  labelId="usuario-vincular-est-parentesco-label"
                  label="Parentesco"
                  value={parentesco}
                  disabled={busy}
                  onChange={(e) => setParentesco(e.target.value)}
                >
                  {PARENTESCO_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControlLabel
                control={
                  <Checkbox
                    size="small"
                    checked={principal}
                    disabled={busy}
                    onChange={(e) => setPrincipal(e.target.checked)}
                  />
                }
                label="Principal"
                sx={{ m: 0 }}
              />

              <Button
                type="button"
                variant="contained"
                size="small"
                disabled={!selectedEst || busy}
                loading={vincularState.isLoading}
                onClick={handleLink}
                sx={{ ml: { sm: "auto" } }}
              >
                Vincular
              </Button>
            </Stack>
          </Stack>
        </Box>
      )}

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
