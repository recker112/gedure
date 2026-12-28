/**
 * MUI
 */
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

/**
 * Barra editorial de paginación en servidor (contador, selector de tamaño de
 * página y botones Anterior/Siguiente). Reutilizable en listados paginados.
 */
export default function PaginationBar({
  meta,
  page,
  perPage,
  perPageOptions = [25, 50, 100],
  noun = "elementos",
  selectId = "listado-per-page",
  onPageChange,
  onPerPageChange,
}) {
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
        {total > 0 ? `Mostrando ${from}–${to} de ${total} ${noun}` : `0 ${noun}`}
      </Typography>

      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{ alignItems: { xs: "stretch", sm: "center" }, justifyContent: "space-between" }}
      >
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: "center", justifyContent: { xs: "space-between", sm: "flex-start" } }}
        >
          <Typography variant="caption" color="textSecondary" component="label" htmlFor={selectId}>
            Por página
          </Typography>
          <Select
            id={selectId}
            size="small"
            value={perPage}
            onChange={(event) => onPerPageChange(Number(event.target.value))}
            sx={{ minWidth: 68, "& .MuiSelect-select": { py: 0.5, fontSize: 13 } }}
          >
            {perPageOptions.map((opt) => (
              <MenuItem key={opt} value={opt}>
                {opt}
              </MenuItem>
            ))}
          </Select>
        </Stack>

        <Stack
          direction="row"
          spacing={0.5}
          sx={{ alignItems: "center", justifyContent: { xs: "space-between", sm: "flex-end" } }}
        >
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
