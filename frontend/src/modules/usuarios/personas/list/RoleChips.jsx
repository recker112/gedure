/**
 * MUI
 */
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";

/**
 * Components
 */
import MarbeteTag from "../../../../components/ui/MarbeteTag";

/**
 * Etiquetas de roles usando `MarbeteTag`: Owner va sólido en `primary` y el
 * resto en tono neutro suave. Con `max` (por defecto 1 en el listado), los
 * roles adicionales se agrupan en `+N` con un Tooltip que lista todos los
 * ocultos. Sin roles: «Sin rol».
 */
export default function RoleChips({ roles = [], rolesByName = {}, max = 1, holeColor = "background.default" }) {
  const labelOf = (name) => rolesByName[name]?.label ?? name;

  if (!roles.length) {
    return (
      <MarbeteTag color="default" variant="soft" holeColor={holeColor} sx={{ color: "text.secondary" }}>
        Sin rol
      </MarbeteTag>
    );
  }

  const visible = max > 0 ? roles.slice(0, max) : roles;
  const rest = roles.slice(visible.length);

  return (
    <Stack direction="row" useFlexGap sx={{ alignItems: "center", flexWrap: "wrap", gap: 0.75 }}>
      {visible.map((name) => {
        const isOwner = name === "owner";
        return (
          <MarbeteTag
            key={name}
            color={isOwner ? "primary" : "default"}
            variant={isOwner ? "solid" : "soft"}
            holeColor={holeColor}
          >
            {labelOf(name)}
          </MarbeteTag>
        );
      })}
      {rest.length > 0 && (
        <Tooltip title={rest.map(labelOf).join(", ")} arrow>
          <span style={{ display: "inline-flex" }}>
            <MarbeteTag
              color="default"
              variant="soft"
              holeColor={holeColor}
              aria-label={`y ${rest.length} más: ${rest.map(labelOf).join(", ")}`}
              sx={{ color: "text.secondary" }}
            >
              {`+${rest.length}`}
            </MarbeteTag>
          </span>
        </Tooltip>
      )}
    </Stack>
  );
}
