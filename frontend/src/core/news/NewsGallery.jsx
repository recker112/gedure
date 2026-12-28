/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CloseIcon from "@mui/icons-material/Close";

/**
 * Components
 */
import AuthImage from "../../components/ui/AuthImage";
import ResponsiveDialog from "../../components/ui/ResponsiveDialog";

/**
 * Galería de fotos de una noticia con visor ampliado sobre `ResponsiveDialog` (`sheet`).
 */
export default function NewsGallery({ imagenes = [], titulo = "Galería" }) {
  const [selectedIndex, setSelectedIndex] = useState(null);

  if (!Array.isArray(imagenes) || imagenes.length === 0) {
    return null;
  }

  const isOpen = selectedIndex !== null && selectedIndex >= 0 && selectedIndex < imagenes.length;
  const current = isOpen ? imagenes[selectedIndex] : null;
  const hasMultiple = imagenes.length > 1;

  const handlePrev = () => {
    setSelectedIndex((prev) => (prev === null ? 0 : (prev - 1 + imagenes.length) % imagenes.length));
  };

  const handleNext = () => {
    setSelectedIndex((prev) => (prev === null ? 0 : (prev + 1) % imagenes.length));
  };

  return (
    <Box component="section" aria-label="Galería de imágenes" sx={{ mt: 5 }}>
      <Typography variant="h6" component="h2" sx={{ mb: 2, fontWeight: 600 }}>
        Galería ({imagenes.length})
      </Typography>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            sm: "repeat(3, minmax(0, 1fr))",
            md: "repeat(4, minmax(0, 1fr))",
          },
          gap: 1.5,
        }}
      >
        {imagenes.map((img, index) => (
          <Box
            key={img.id ?? img.url}
            component="button"
            type="button"
            onClick={() => setSelectedIndex(index)}
            aria-label={img.pie ? `Ver imagen: ${img.pie}` : `Ver imagen ${index + 1} de ${imagenes.length}`}
            sx={{
              p: 0,
              m: 0,
              minWidth: 0,
              color: "text.primary",
              fontFamily: "inherit",
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
              overflow: "hidden",
              bgcolor: "background.paper",
              cursor: "pointer",
              textAlign: "left",
              display: "flex",
              flexDirection: "column",
              transition: "border-color 0.18s ease",
              "&:hover": { borderColor: "primary.main" },
              "&:focus-visible": {
                outline: "2px solid",
                outlineColor: "primary.main",
                outlineOffset: 2,
              },
            }}
          >
            <AuthImage
              src={img.url}
              alt={img.pie || `${titulo} — foto ${index + 1}`}
              loading="lazy"
              fallbackHeight={132}
              sx={{ width: "100%", height: 132, objectFit: "cover", display: "block" }}
            />
            {img.pie && (
              <Typography
                variant="caption"
                color="textSecondary"
                sx={{
                  px: 1,
                  py: 0.75,
                  width: "100%",
                  overflowWrap: "anywhere",
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {img.pie}
              </Typography>
            )}
          </Box>
        ))}
      </Box>

      <ResponsiveDialog
        open={isOpen}
        onClose={() => setSelectedIndex(null)}
        variant="sheet"
        maxWidth="md"
        fullWidth
        aria-labelledby="galeria-visor-titulo"
      >
        <DialogTitle
          id="galeria-visor-titulo"
          sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, pr: 1.5 }}
        >
          <Typography variant="subtitle1" component="span" sx={{ fontWeight: 600 }}>
            {isOpen ? `Imagen ${selectedIndex + 1} / ${imagenes.length}` : "Galería"}
          </Typography>
          <IconButton aria-label="Cerrar visor" onClick={() => setSelectedIndex(null)} size="small">
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {current && (
            <Stack spacing={1.5} sx={{ alignItems: "center" }}>
              <AuthImage
                src={current.url}
                alt={current.pie || `${titulo} — foto ${selectedIndex + 1}`}
                fallbackHeight={260}
                sx={{
                  width: "100%",
                  maxHeight: "65dvh",
                  objectFit: "contain",
                  borderRadius: 1,
                  bgcolor: "background.default",
                }}
              />
              {current.pie && (
                <Typography variant="body2" color="textSecondary" sx={{ textAlign: "center", overflowWrap: "anywhere" }}>
                  {current.pie}
                </Typography>
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ justifyContent: "space-between", px: 2 }}>
          <Stack direction="row" spacing={1}>
            {hasMultiple && (
              <>
                <Button size="small" variant="outlined" startIcon={<ChevronLeftIcon />} onClick={handlePrev}>
                  Anterior
                </Button>
                <Button size="small" variant="outlined" endIcon={<ChevronRightIcon />} onClick={handleNext}>
                  Siguiente
                </Button>
              </>
            )}
          </Stack>
          <Button size="small" onClick={() => setSelectedIndex(null)}>
            Cerrar
          </Button>
        </DialogActions>
      </ResponsiveDialog>
    </Box>
  );
}
