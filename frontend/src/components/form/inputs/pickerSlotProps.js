/**
 * `slotProps` compartidos del popover/diálogo de los pickers (`DateInput`),
 * para que destaquen limpiamente sobre cualquier panel o diálogo en tema claro
 * y oscuro:
 * - `desktopPaper` / `mobilePaper`: superficie limpia (`background.surface` en
 *   claro, `background.paper` en oscuro), borde `divider` y sin capa de
 *   elevación semitransparente.
 * - `popper`: por encima del diálogo o drawer que lo abre (`zIndex.modal + 1`).
 */
const pickerPaperSx = {
  bgcolor: (theme) => (theme.palette.mode === "light" ? theme.palette.background.surface : theme.palette.background.paper),
  backgroundImage: "none",
  border: 1,
  borderColor: "divider",
};

export const pickerPopoverSlotProps = {
  desktopPaper: {
    sx: {
      ...pickerPaperSx,
      width: "max-content",
      maxWidth: "calc(100vw - 16px)",
      overflow: "visible",
    },
  },
  mobilePaper: {
    sx: pickerPaperSx,
  },
  popper: {
    disablePortal: false,
    sx: { zIndex: (theme) => theme.zIndex.modal + 1 },
  },
};
