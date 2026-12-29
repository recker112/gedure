/**
 * React
 */
import { useSearchParams } from "react-router-dom";

/**
 * RHF
 */
import { FormProvider, useForm } from "react-hook-form";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { InputHook } from "../../components/form/inputs/InputHook";
import {
  REQUIRED,
  direccionRules,
  normalizeDireccion,
  normalizeTelefono,
  telefonoRules,
} from "../../components/form/rules";
import LoadError from "../../components/ui/LoadError";
import { formatDateTime } from "../../components/utils/dates";

/**
 * Module
 */
import { useGetPerfilCuentaQuery, useUpdatePerfilCuentaMutation } from "./cuentaApi";

const ROLE_LABELS = {
  owner: "Owner",
  admin: "Administrador",
  profesor: "Profesor",
  representante: "Representante",
};

const nameRules = {
  required: REQUIRED,
  validate: (v) => String(v ?? "").trim() !== "" || REQUIRED,
  maxLength: { value: 255, message: "Máximo 255 caracteres" },
};

const CARD_SX = {
  p: { xs: 2, sm: 3 },
  border: 1,
  borderColor: "divider",
  borderRadius: 1,
  bgcolor: "background.surface",
};

function PerfilForm({ perfil }) {
  const [updatePerfil, { isLoading: isSaving }] = useUpdatePerfilCuentaMutation();

  const methods = useForm({
    defaultValues: {
      name: perfil.name ?? "",
      telefono: perfil.telefono ?? "",
      direccion: perfil.direccion ?? "",
      sexo: perfil.sexo ?? "",
    },
    mode: "onChange",
  });

  const {
    handleSubmit,
    reset,
    setError,
    formState: { isDirty },
  } = methods;

  const onSubmit = async (values) => {
    const body = {
      name: String(values.name ?? "").trim(),
      telefono: normalizeTelefono(String(values.telefono ?? "")) || null,
      direccion: normalizeDireccion(String(values.direccion ?? "")) || null,
      sexo: values.sexo || null,
    };

    try {
      await updatePerfil({ body, setError }).unwrap();
    } catch {
      // `updatePerfilCuenta` ya mostró el aviso y mapeó errores 422.
    }
  };

  return (
    <FormProvider {...methods}>
      <Box component="form" noValidate onSubmit={handleSubmit(onSubmit)} sx={CARD_SX}>
        <Stack spacing={2.5}>
          <Box>
            <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
              Datos personales
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
              Mantén actualizados tu nombre y datos de contacto.
            </Typography>
          </Box>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
              gap: 2,
            }}
          >
            <InputHook
              name="name"
              label="Nombre completo"
              size="small"
              fullWidth
              disabled={isSaving}
              rules={nameRules}
            />

            <InputHook
              name="telefono"
              label="Teléfono"
              placeholder="0412-1234567"
              size="small"
              fullWidth
              disabled={isSaving}
              rules={telefonoRules}
            />
          </Box>

          <InputHook
            name="sexo"
            select
            label="Sexo"
            size="small"
            fullWidth
            disabled={isSaving}
            sx={{ maxWidth: { sm: 260 } }}
          >
            <MenuItem value="">Sin especificar</MenuItem>
            <MenuItem value="F">Femenino</MenuItem>
            <MenuItem value="M">Masculino</MenuItem>
          </InputHook>

          <InputHook
            name="direccion"
            label="Dirección de habitación"
            size="small"
            fullWidth
            multiline
            minRows={2}
            disabled={isSaving}
            rules={direccionRules}
          />

          <Stack direction="row" spacing={1.5} sx={{ justifyContent: "flex-end", flexWrap: "wrap", rowGap: 1 }}>
            <Button type="button" color="inherit" disabled={!isDirty || isSaving} onClick={() => reset()}>
              Descartar
            </Button>
            <Button type="submit" variant="contained" loading={isSaving} disabled={!isDirty}>
              Guardar cambios
            </Button>
          </Stack>
        </Stack>
      </Box>
    </FormProvider>
  );
}

/**
 * Pestaña Perfil de Mi cuenta: datos de acceso de solo lectura y formulario
 * editable de nombre y contacto.
 */
export default function PerfilTab() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: perfil, isLoading, isError, refetch } = useGetPerfilCuentaQuery();

  const goToSeguridad = () => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", "seguridad");
    setSearchParams(next, { replace: true });
  };

  if (isLoading) {
    return (
      <Stack spacing={3}>
        <Skeleton variant="rounded" height={148} />
        <Skeleton variant="rounded" height={280} />
      </Stack>
    );
  }

  if (isError || !perfil) {
    return <LoadError title="No pudimos cargar tu perfil" onRetry={refetch} />;
  }

  const perfilKey = [
    perfil.id,
    perfil.name ?? "",
    perfil.telefono ?? "",
    perfil.direccion ?? "",
    perfil.sexo ?? "",
  ].join("|");

  return (
    <Stack spacing={3}>
      <Box sx={CARD_SX}>
        <Stack spacing={2}>
          <Box>
            <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
              Datos de acceso
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
              Tu usuario/cédula es gestionado por la administración del plantel. Puedes cambiar tu correo desde Seguridad.
            </Typography>
          </Box>

          <Divider />

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
              gap: 2,
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="caption" color="textSecondary">
                Usuario / Cédula
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: "monospace", overflowWrap: "anywhere" }}>
                {perfil.username}
              </Typography>
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Typography variant="caption" color="textSecondary">
                Correo electrónico
              </Typography>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.25 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                  {perfil.email}
                </Typography>
                <Button size="small" onClick={goToSeguridad} sx={{ minWidth: 0, px: 0.75, py: 0.25 }}>
                  Cambiar correo
                </Button>
              </Stack>
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Typography variant="caption" color="textSecondary" sx={{ display: "block", mb: 0.5 }}>
                Roles asignados
              </Typography>
              <Stack direction="row" spacing={0.75} sx={{ flexWrap: "wrap", rowGap: 0.5 }}>
                {(perfil.roles ?? []).length > 0 ? (
                  perfil.roles.map((rol) => (
                    <Chip key={rol} size="small" label={ROLE_LABELS[rol] ?? rol} variant="outlined" />
                  ))
                ) : (
                  <Typography variant="body2" color="textSecondary">
                    —
                  </Typography>
                )}
              </Stack>
            </Box>

            {perfil.last_login_at && (
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" color="textSecondary">
                  Último acceso
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {formatDateTime(perfil.last_login_at)}
                </Typography>
              </Box>
            )}
          </Box>
        </Stack>
      </Box>

      <PerfilForm key={perfilKey} perfil={perfil} />
    </Stack>
  );
}
