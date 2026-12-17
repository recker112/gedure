/**
 * MUI
 */
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutlined";

/**
 * Components
 */
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import { initialsOf } from "../../../hooks/auth/useSessionNav";
import { useIsDesktop } from "../../../hooks/theme/useIsDesktop";

/**
 * Module
 */
import { PER_PAGE_OPTIONS } from "../usuariosFilters";
import { formatDateTime } from "../permissionLabels";
import EstadoChip from "./EstadoChip";
import RoleChips from "./RoleChips";

function ListSkeleton({ isDesktop }) {
  return (
    <Box sx={{ borderTop: 1, borderColor: "text.primary" }}>
      {[0, 1, 2, 3, 4].map((idx) => (
        <Stack
          key={idx}
          direction="row"
          spacing={2}
          sx={{
            py: 2,
            px: 1.5,
            alignItems: "center",
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <Skeleton variant="circular" width={36} height={36} />
          <Box sx={{ flexGrow: 1 }}>
            <Skeleton width={isDesktop ? "32%" : "65%"} height={20} />
            <Skeleton width={isDesktop ? "22%" : "48%"} height={16} />
          </Box>
          {isDesktop && <Skeleton width={96} height={24} />}
          <Skeleton width={76} height={24} />
        </Stack>
      ))}
    </Box>
  );
}

function PaginationBar({ meta, page, perPage, onPageChange, onPerPageChange }) {
  const total = meta?.total ?? 0;
  const lastPage = meta?.last_page ?? 1;
  const from = meta?.from ?? 0;
  const to = meta?.to ?? 0;

  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={1.5}
      sx={{
        mt: 2.5,
        alignItems: { xs: "stretch", sm: "center" },
        justifyContent: "space-between",
      }}
    >
      <Typography variant="caption" color="textSecondary">
        {total > 0 ? `Mostrando ${from}–${to} de ${total} personas` : "0 personas"}
      </Typography>

      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", justifyContent: "space-between" }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Typography variant="caption" color="textSecondary" component="label" htmlFor="usuarios-per-page">
            Por página
          </Typography>
          <Select
            id="usuarios-per-page"
            size="small"
            value={perPage}
            onChange={(event) => onPerPageChange(Number(event.target.value))}
            sx={{ minWidth: 68, "& .MuiSelect-select": { py: 0.5, fontSize: 13 } }}
          >
            {PER_PAGE_OPTIONS.map((opt) => (
              <MenuItem key={opt} value={opt}>
                {opt}
              </MenuItem>
            ))}
          </Select>
        </Stack>

        <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
          <Button
            size="small"
            variant="outlined"
            disabled={page <= 1}
            startIcon={<ChevronLeftIcon fontSize="small" />}
            onClick={() => onPageChange(page - 1)}
          >
            Anterior
          </Button>
          <Typography variant="caption" color="textSecondary" sx={{ px: 1, whiteSpace: "nowrap" }}>
            {page} / {lastPage}
          </Typography>
          <Button
            size="small"
            variant="outlined"
            disabled={page >= lastPage}
            endIcon={<ChevronRightIcon fontSize="small" />}
            onClick={() => onPageChange(page + 1)}
          >
            Siguiente
          </Button>
        </Stack>
      </Stack>
    </Stack>
  );
}

function RowCheckbox({ usuario, checked, lock, onToggle }) {
  const box = (
    <Checkbox
      size="small"
      checked={checked}
      disabled={Boolean(lock)}
      onClick={(event) => event.stopPropagation()}
      onChange={() => onToggle(usuario.id)}
      slotProps={{ input: { "aria-label": `Seleccionar a ${usuario.name}` } }}
      sx={{ p: 0.5 }}
    />
  );

  if (!lock) return box;

  return (
    <Tooltip title={lock} arrow>
      <span onClick={(event) => event.stopPropagation()} style={{ display: "inline-flex" }}>
        {box}
      </span>
    </Tooltip>
  );
}

/**
 * Listado de personas sin caja/Paper (directamente sobre el lienzo): tabla con
 * cabecera en versalitas en escritorio y lista separada por filetes en móvil.
 * Soporta selección de filas en bloque cuando `selection?.enabled` es true.
 */
export default function UsuariosList({
  items = [],
  meta,
  rolesByName,
  selectedId,
  selection,
  page,
  perPage,
  isLoading,
  isFetching,
  isError,
  filtered,
  onSelect,
  onRetry,
  onResetFilters,
  onPageChange,
  onPerPageChange,
}) {
  const isDesktop = useIsDesktop();
  const selecting = Boolean(selection?.enabled);

  if (isLoading) return <ListSkeleton isDesktop={isDesktop} />;

  if (isError && items.length === 0) {
    return (
      <LoadError
        title="No se pudo cargar el listado de personas"
        text="Revisa tu conexión e inténtalo de nuevo."
        onRetry={onRetry}
      />
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={PeopleOutlineIcon}
        title={filtered ? "Ninguna persona coincide con los filtros" : "Aún no hay personas registradas"}
        text={
          filtered
            ? "Prueba cambiando la búsqueda o limpiando los filtros activos."
            : "Cuando se registren cuentas en el colegio aparecerán aquí."
        }
        action={
          filtered && (
            <Button variant="outlined" onClick={onResetFilters}>
              Limpiar filtros
            </Button>
          )
        }
      />
    );
  }

  return (
    <Box sx={{ opacity: isFetching ? 0.65 : 1, transition: "opacity 0.16s ease" }}>
      {isDesktop ? (
        <Box sx={{ overflowX: "auto" }}>
          <Box
            component="table"
            aria-label="Listado de personas"
            sx={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left",
              "& th": {
                px: 1.5,
                py: 1.25,
                fontSize: 11.5,
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "text.secondary",
                borderBottom: 1,
                borderColor: "text.primary",
                whiteSpace: "nowrap",
              },
              "& td": {
                px: 1.5,
                py: 1.5,
                borderBottom: 1,
                borderColor: "divider",
                verticalAlign: "middle",
              },
            }}
          >
            <thead>
              <tr>
                {selecting && (
                  <th scope="col" style={{ width: 42, paddingRight: 0 }}>
                    <Checkbox
                      size="small"
                      checked={selection.allSelected}
                      indeterminate={selection.someSelected && !selection.allSelected}
                      disabled={selection.eligibleCount === 0}
                      onChange={selection.onToggleAll}
                      slotProps={{ input: { "aria-label": "Seleccionar página" } }}
                      sx={{ p: 0.5 }}
                    />
                  </th>
                )}
                <th scope="col">Persona</th>
                <th scope="col">Correo</th>
                <th scope="col">Roles</th>
                <th scope="col">Estado</th>
                <th scope="col" style={{ textAlign: "right" }}>Último acceso</th>
              </tr>
            </thead>
            <tbody>
              {items.map((usuario) => {
                const isPanelSelected = selectedId === usuario.id;
                const isChecked = selecting && selection.isSelected(usuario.id);
                const highlighted = isPanelSelected || isChecked;
                const holeColor = highlighted ? "primary.light" : "background.default";
                const lock = selecting ? selection.lockReason(usuario) : null;

                return (
                  <Box
                    key={usuario.id}
                    component="tr"
                    onClick={() => onSelect(usuario)}
                    sx={{
                      cursor: "pointer",
                      bgcolor: highlighted ? "primary.light" : "transparent",
                      borderLeft: 3,
                      borderLeftStyle: "solid",
                      borderLeftColor: highlighted ? "primary.main" : "transparent",
                      transition: "background-color 0.15s ease, border-color 0.15s ease",
                      "&:hover": {
                        bgcolor: highlighted ? "primary.light" : "action.hover",
                        borderLeftColor: highlighted ? "primary.main" : "divider",
                      },
                    }}
                  >
                    {selecting && (
                      <td style={{ paddingRight: 0 }}>
                        <RowCheckbox usuario={usuario} checked={isChecked} lock={lock} onToggle={selection.onToggle} />
                      </td>
                    )}
                    <td>
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                        <Avatar
                          aria-hidden
                          sx={{
                            width: 34,
                            height: 34,
                            fontSize: 12.5,
                            fontWeight: 700,
                            bgcolor: highlighted ? "primary.main" : "background.paper",
                            color: highlighted ? "primary.contrastText" : "primary.main",
                            border: 1,
                            borderColor: highlighted ? "primary.main" : "divider",
                          }}
                        >
                          {initialsOf(usuario.name || usuario.username)}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <ButtonBase
                            onClick={(event) => {
                              event.stopPropagation();
                              onSelect(usuario);
                            }}
                            sx={{ textAlign: "left", display: "block", fontWeight: 600, fontSize: 14, color: "text.primary" }}
                          >
                            {usuario.name}
                          </ButtonBase>
                          <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                            {usuario.username}
                          </Typography>
                        </Box>
                      </Stack>
                    </td>
                    <td>
                      <Typography variant="body2" color="textSecondary" noWrap sx={{ maxWidth: 240 }}>
                        {usuario.email}
                      </Typography>
                    </td>
                    <td>
                      <RoleChips roles={usuario.roles} rolesByName={rolesByName} max={1} holeColor={holeColor} />
                    </td>
                    <td>
                      <EstadoChip estado={usuario.estado} />
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <Typography variant="caption" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
                        {formatDateTime(usuario.last_login_at, "Sin accesos")}
                      </Typography>
                    </td>
                  </Box>
                );
              })}
            </tbody>
          </Box>
        </Box>
      ) : (
        <Box sx={{ borderTop: 1, borderColor: "text.primary" }}>
          {selecting && selection.eligibleCount > 0 && (
            <Stack
              direction="row"
              spacing={1}
              sx={{ py: 1, px: 1.5, alignItems: "center", borderBottom: 1, borderColor: "divider" }}
            >
              <Checkbox
                size="small"
                checked={selection.allSelected}
                indeterminate={selection.someSelected && !selection.allSelected}
                onChange={selection.onToggleAll}
                slotProps={{ input: { "aria-label": "Seleccionar página" } }}
                sx={{ p: 0.5 }}
              />
              <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>
                Seleccionar página
              </Typography>
            </Stack>
          )}

          {items.map((usuario) => {
            const isPanelSelected = selectedId === usuario.id;
            const isChecked = selecting && selection.isSelected(usuario.id);
            const highlighted = isPanelSelected || isChecked;
            const holeColor = highlighted ? "primary.light" : "background.default";
            const lock = selecting ? selection.lockReason(usuario) : null;

            return (
              <Box
                key={usuario.id}
                onClick={() => onSelect(usuario)}
                sx={{
                  cursor: "pointer",
                  py: 2,
                  px: 1.5,
                  borderBottom: 1,
                  borderBottomColor: "divider",
                  borderLeft: 3,
                  borderLeftStyle: "solid",
                  borderLeftColor: highlighted ? "primary.main" : "transparent",
                  bgcolor: highlighted ? "primary.light" : "transparent",
                  "&:hover": { bgcolor: highlighted ? "primary.light" : "action.hover" },
                }}
              >
                <Stack direction="row" spacing={1.25} sx={{ alignItems: "flex-start", justifyContent: "space-between", mb: 1 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", minWidth: 0 }}>
                    {selecting && (
                      <RowCheckbox usuario={usuario} checked={isChecked} lock={lock} onToggle={selection.onToggle} />
                    )}
                    <Box sx={{ minWidth: 0 }}>
                      <ButtonBase
                        onClick={(event) => {
                          event.stopPropagation();
                          onSelect(usuario);
                        }}
                        sx={{ textAlign: "left", display: "block", fontWeight: 700, fontSize: 15, color: "text.primary" }}
                      >
                        {usuario.name}
                      </ButtonBase>
                      <Typography variant="caption" color="textSecondary" component="p" sx={{ fontFamily: "monospace" }}>
                        {usuario.username}
                      </Typography>
                      <Typography variant="caption" color="textSecondary" component="p" noWrap>
                        {usuario.email}
                      </Typography>
                    </Box>
                  </Stack>
                  <EstadoChip estado={usuario.estado} />
                </Stack>

                <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1, mt: 1 }}>
                  <RoleChips roles={usuario.roles} rolesByName={rolesByName} max={1} holeColor={holeColor} />
                  <Typography variant="caption" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
                    {formatDateTime(usuario.last_login_at, "Sin accesos")}
                  </Typography>
                </Stack>
              </Box>
            );
          })}
        </Box>
      )}

      <PaginationBar
        meta={meta}
        page={page}
        perPage={perPage}
        onPageChange={onPageChange}
        onPerPageChange={onPerPageChange}
      />
    </Box>
  );
}
