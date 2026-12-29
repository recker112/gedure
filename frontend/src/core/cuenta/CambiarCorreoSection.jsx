/**
 * React
 */
import { useEffect, useState } from "react";

/**
 * RHF
 */
import { FormProvider, useForm } from "react-hook-form";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { InputHook } from "../../components/form/inputs/InputHook";
import { InputPasswordHook } from "../../components/form/inputs/InputPasswordHook";
import { OTPHook } from "../../components/form/inputs/OTPHook";
import {
  REQUIRED,
  isOtpExhausted,
  otpRules,
  passwordRules,
} from "../../components/form/rules";

/**
 * Module
 */
import {
  useConfirmarCambioEmailCuentaMutation,
  useSolicitarCambioEmailCuentaMutation,
} from "./cuentaApi";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CARD_SX = {
  p: { xs: 2, sm: 3 },
  border: 1,
  borderColor: "divider",
  borderRadius: 1,
  bgcolor: "background.surface",
};

const REQUEST_DEFAULTS = {
  email: "",
  current_password: "",
};

const CONFIRM_DEFAULTS = {
  otp: "",
};

function RequestEmailStep({ currentEmail, onRequested }) {
  const [solicitarCambio, { isLoading: requesting }] = useSolicitarCambioEmailCuentaMutation();

  const methods = useForm({
    defaultValues: REQUEST_DEFAULTS,
    mode: "onChange",
  });

  const { handleSubmit, setError, reset } = methods;

  const onSubmit = async (values) => {
    const email = String(values.email ?? "").trim().toLowerCase();
    const currentPassword = values.current_password;

    try {
      const res = await solicitarCambio({
        body: { email, current_password: currentPassword },
        setError,
      }).unwrap();

      reset(REQUEST_DEFAULTS);
      onRequested({
        email: res?.data?.email ?? email,
        password: currentPassword,
        expiresInMinutes: res?.data?.expires_in_minutes ?? 15,
        cooldownSeconds: res?.data?.cooldown_seconds ?? 30,
      });
    } catch {
      // `solicitarCambioEmailCuenta` ya mostró el aviso y mapeó errores 422.
    }
  };

  return (
    <FormProvider {...methods}>
      <Box component="form" noValidate onSubmit={handleSubmit(onSubmit)}>
        <Stack spacing={2.5}>
          <Stack spacing={2} sx={{ maxWidth: 460 }}>
            <InputHook
              name="email"
              type="email"
              label="Nuevo correo electrónico"
              autoComplete="email"
              size="small"
              fullWidth
              disabled={requesting}
              rules={{
                required: REQUIRED,
                maxLength: { value: 255, message: "Máximo 255 caracteres" },
                validate: (value) => {
                  const clean = String(value ?? "").trim().toLowerCase();
                  if (!clean) return REQUIRED;
                  if (!EMAIL_REGEX.test(clean)) return "Introduce un correo electrónico válido";
                  if (currentEmail && clean === currentEmail.trim().toLowerCase()) {
                    return "El nuevo correo debe ser diferente al actual.";
                  }
                  return true;
                },
              }}
            />

            <InputPasswordHook
              name="current_password"
              label="Contraseña actual"
              autoComplete="current-password"
              size="small"
              fullWidth
              disabled={requesting}
              rules={passwordRules}
            />
          </Stack>

          <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
            <Button type="submit" variant="contained" loading={requesting}>
              Enviar código
            </Button>
          </Stack>
        </Stack>
      </Box>
    </FormProvider>
  );
}

function ConfirmEmailStep({ pending, onConfirmed, onCancel, onResent }) {
  const [confirmarCambio, { isLoading: confirming }] = useConfirmarCambioEmailCuentaMutation();
  const [solicitarCambio, { isLoading: resending }] = useSolicitarCambioEmailCuentaMutation();
  const [cooldown, setCooldown] = useState(pending.cooldownSeconds ?? 30);
  const [exhausted, setExhausted] = useState(false);

  const methods = useForm({
    defaultValues: CONFIRM_DEFAULTS,
    mode: "onChange",
  });

  const { handleSubmit, setError, reset } = methods;

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const onSubmit = async (values) => {
    try {
      await confirmarCambio({
        body: { otp: String(values.otp ?? "").trim().toUpperCase() },
        setError,
      }).unwrap();
      reset(CONFIRM_DEFAULTS);
      onConfirmed();
    } catch (err) {
      if (isOtpExhausted(err?.data?.msg)) {
        setExhausted(true);
      }
    }
  };

  const handleResend = async () => {
    try {
      const res = await solicitarCambio({
        body: { email: pending.email, current_password: pending.password },
      }).unwrap();
      reset(CONFIRM_DEFAULTS);
      setExhausted(false);
      const nextCooldown = res?.data?.cooldown_seconds ?? 30;
      setCooldown(nextCooldown);
      onResent?.(nextCooldown);
    } catch (err) {
      const retryAfter = Number(err?.data?.retry_after);
      if (err?.status === 429 && Number.isFinite(retryAfter) && retryAfter > 0) {
        setCooldown(Math.ceil(retryAfter));
      }
    }
  };

  const busy = confirming || resending;

  return (
    <FormProvider {...methods}>
      <Box component="form" noValidate onSubmit={handleSubmit(onSubmit)}>
        <Stack spacing={2.5}>
          <Alert severity={exhausted ? "warning" : "info"}>
            Enviamos un código de 6 dígitos a <strong>{pending.email}</strong>. Caduca en{" "}
            {pending.expiresInMinutes} minutos.
          </Alert>

          <Box sx={{ maxWidth: 340 }}>
            <OTPHook
              name="otp"
              label="Código de verificación"
              length={6}
              rules={otpRules}
              helperText="Revisa tu bandeja de entrada o la carpeta de spam."
            />
          </Box>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            sx={{ justifyContent: "space-between", alignItems: { xs: "stretch", sm: "center" } }}
          >
            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
              <Button
                type="button"
                size="small"
                variant="outlined"
                color={exhausted ? "warning" : "inherit"}
                disabled={busy || cooldown > 0}
                loading={resending}
                onClick={handleResend}
              >
                {cooldown > 0 ? `Reenviar código (${cooldown}s)` : "Reenviar código"}
              </Button>
              <Button type="button" size="small" color="inherit" disabled={busy} onClick={onCancel}>
                Cambiar correo
              </Button>
            </Stack>

            <Button type="submit" variant="contained" loading={confirming} disabled={resending || exhausted}>
              Confirmar cambio
            </Button>
          </Stack>
        </Stack>
      </Box>
    </FormProvider>
  );
}

/**
 * Cambio de correo propio verificado en dos pasos: contraseña actual + código
 * de 6 dígitos enviado al nuevo buzón.
 */
export default function CambiarCorreoSection({ perfil }) {
  const [pending, setPending] = useState(null);

  return (
    <Box sx={CARD_SX}>
      <Stack spacing={2.5}>
        <Box>
          <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
            Cambiar correo electrónico
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
            Enviaremos un código al nuevo correo para verificarlo. Al confirmarlo, se cerrarán tus demás sesiones activas.
          </Typography>
          {perfil?.email && (
            <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.75, overflowWrap: "anywhere" }}>
              Correo actual: <strong>{perfil.email}</strong>
            </Typography>
          )}
        </Box>

        {pending ? (
          <ConfirmEmailStep
            key={pending.email}
            pending={pending}
            onConfirmed={() => setPending(null)}
            onCancel={() => setPending(null)}
            onResent={(cooldownSeconds) =>
              setPending((prev) => (prev ? { ...prev, cooldownSeconds } : prev))
            }
          />
        ) : (
          <RequestEmailStep
            currentEmail={perfil?.email ?? ""}
            onRequested={(nextPending) => setPending(nextPending)}
          />
        )}
      </Stack>
    </Box>
  );
}
