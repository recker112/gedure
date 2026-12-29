/**
 * RHF
 */
import { FormProvider, useForm } from "react-hook-form";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { InputPasswordHook } from "../../components/form/inputs/InputPasswordHook";
import { REQUIRED, newPasswordRules, passwordRules } from "../../components/form/rules";
import { formatDateTime } from "../../components/utils/dates";

/**
 * Module
 */
import CambiarCorreoSection from "./CambiarCorreoSection";
import { useGetPerfilCuentaQuery, useUpdatePasswordCuentaMutation } from "./cuentaApi";
import SesionesSection from "./SesionesSection";

const DEFAULT_VALUES = {
  current_password: "",
  password: "",
  password_confirmation: "",
};

const CARD_SX = {
  p: { xs: 2, sm: 3 },
  border: 1,
  borderColor: "divider",
  borderRadius: 1,
  bgcolor: "background.surface",
};

/**
 * Pestaña Seguridad de Mi cuenta: cambio de contraseña y gestión de sesiones
 * activas.
 */
export default function SeguridadTab() {
  const { data: perfil } = useGetPerfilCuentaQuery();
  const [updatePassword, { isLoading: saving }] = useUpdatePasswordCuentaMutation();

  const methods = useForm({
    defaultValues: DEFAULT_VALUES,
    mode: "onChange",
  });

  const { handleSubmit, getValues, reset, setError } = methods;

  const onSubmit = async (values) => {
    try {
      await updatePassword({
        body: {
          current_password: values.current_password,
          password: values.password,
          password_confirmation: values.password_confirmation,
        },
        setError,
      }).unwrap();
      reset(DEFAULT_VALUES);
    } catch {
      // `updatePasswordCuenta` ya mostró el aviso y mapeó errores 422.
    }
  };

  return (
    <Stack spacing={3}>
      <FormProvider {...methods}>
        <Box component="form" noValidate onSubmit={handleSubmit(onSubmit)} sx={CARD_SX}>
          <Stack spacing={2.5}>
            <Box>
              <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
                Cambiar contraseña
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
                Al cambiar tu contraseña, se cerrarán automáticamente tus demás sesiones activas.
              </Typography>
              {perfil?.password_changed_at && (
                <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.75 }}>
                  Último cambio: {formatDateTime(perfil.password_changed_at)}
                </Typography>
              )}
            </Box>

            <Stack spacing={2} sx={{ maxWidth: 460 }}>
              <InputPasswordHook
                name="current_password"
                label="Contraseña actual"
                autoComplete="current-password"
                size="small"
                fullWidth
                disabled={saving}
                rules={passwordRules}
              />

              <InputPasswordHook
                name="password"
                label="Nueva contraseña"
                autoComplete="new-password"
                size="small"
                fullWidth
                disabled={saving}
                helperText="Mínimo 8 caracteres, con al menos una letra y un número."
                rules={newPasswordRules}
              />

              <InputPasswordHook
                name="password_confirmation"
                label="Confirmar nueva contraseña"
                autoComplete="new-password"
                size="small"
                fullWidth
                disabled={saving}
                rules={{
                  required: REQUIRED,
                  validate: (value) => value === getValues("password") || "Las contraseñas no coinciden",
                }}
              />
            </Stack>

            <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
              <Button type="submit" variant="contained" loading={saving}>
                Actualizar contraseña
              </Button>
            </Stack>
          </Stack>
        </Box>
      </FormProvider>

      <CambiarCorreoSection perfil={perfil} />

      <SesionesSection />
    </Stack>
  );
}
