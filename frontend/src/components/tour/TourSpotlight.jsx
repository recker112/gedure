import Box from "@mui/material/Box";
import Portal from "@mui/material/Portal";
import { alpha, useTheme } from "@mui/material/styles";

const PAD = 8;

export default function TourSpotlight({ rect, interactive = false }) {
  const theme = useTheme();
  const veil = alpha(theme.palette.common.black, theme.palette.mode === "dark" ? 0.7 : 0.55);
  const layer = { position: "fixed", zIndex: theme.zIndex.modal + 1 };

  if (!rect) {
    return (
      <Portal>
        <Box aria-hidden data-tour-veil="" sx={{ ...layer, inset: 0, bgcolor: veil }} />
      </Portal>
    );
  }

  const top = rect.top - PAD;
  const left = rect.left - PAD;
  const width = rect.width + PAD * 2;
  const height = rect.height + PAD * 2;
  const blockers = [
    { top: 0, left: 0, right: 0, height: Math.max(0, top) },
    { top: top + height, left: 0, right: 0, bottom: 0 },
    { top, left: 0, width: Math.max(0, left), height },
    { top, left: left + width, right: 0, height },
  ];
  if (!interactive) blockers.push({ top, left, width, height });

  return (
    <Portal>
      <Box
        aria-hidden
        data-tour-spotlight=""
        style={{ top, left, width, height }}
        sx={{
          ...layer,
          pointerEvents: "none",
          borderRadius: `${theme.shape.borderRadius}px`,
          boxShadow: `0 0 0 9999px ${veil}`,
          transition: theme.transitions.create(["top", "left", "width", "height"], {
            duration: theme.transitions.duration.short,
          }),
        }}
      />
      {blockers.map((style, i) => (
        <Box key={i} aria-hidden data-tour-blocker="" style={style} sx={layer} />
      ))}
    </Portal>
  );
}
