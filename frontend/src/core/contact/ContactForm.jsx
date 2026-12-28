/**
 * React
 */
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useDispatch } from "react-redux";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";

/**
 * Store
 */
import { backendText, handleQueryError } from "../../store/services/ReduxDefault";
import { useSendContactoPublicoMutation } from "../../store/services/publico/publicoApi";

export const MAX_MESSAGE = 1000;

const DEFAULT_VALUES = {
  nombre_contacto: "",
  email_contacto: "",
  telefono_contacto: "",
  asunto: "",
  mensaje: "",
  website: "",
};

/**
 * Formulario público de contacto conectado a `POST /api/v1/publico/contacto`
 * (con `throttle:contacto` y campo honeypot `website`).
 */
export default function ContactForm() {
  const dispatch = useDispatch();
  const [sendContacto, { isLoading }] = useSendContactoPublicoMutation();
  const [feedback, setFeedback] = useState(null);
  const [submitError, setSubmitError] = useState(null);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({ defaultValues: DEFAULT_VALUES });

  const mensajeValue = useWatch({ control, name: "mensaje" }) ?? "";

  const onSubmit = async (values) => {
    setFeedback(null);
    setSubmitError(null);

    try {
      const response = await sendContacto(values).unwrap();
      reset(DEFAULT_VALUES);
      setFeedback({
        msg: response?.msg ?? "Hemos recibido tu mensaje. Te responderemos a la brevedad.",
        codigo: response?.data?.codigo ?? null,
      });
    } catch (err) {
      handleQueryError({ error: err }, dispatch, setError);
      if (err?.status === 429) {
        setSubmitError(
          backendText(429, err?.data) ?? "Demasiados intentos. Espera un momento e inténtalo de nuevo.",
        );
      } else if (err?.status !== 422) {
        setSubmitError("No pudimos enviar tu mensaje en este momento. Inténtalo nuevamente.");
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} aria-label="Formulario de contacto">
      <Box
        aria-hidden="true"
        sx={{ position: "absolute", left: "-9999px", width: "1px", height: "1px", overflow: "hidden" }}
      >
        <label htmlFor="contact-website">Sitio web</label>
        <input
          id="contact-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          {...register("website")}
        />
      </Box>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            name="nombre_contacto"
            control={control}
            rules={{
              required: "Ingresa tu nombre y apellido.",
              minLength: { value: 3, message: "Debe tener al menos 3 caracteres." },
              maxLength: { value: 120, message: "Máximo 120 caracteres." },
            }}
            render={({ field }) => (
              <TextField
                {...field}
                label="Nombre y apellido"
                autoComplete="name"
                required
                fullWidth
                error={Boolean(errors.nombre_contacto)}
                helperText={errors.nombre_contacto?.message}
                slotProps={{ htmlInput: { minLength: 3, maxLength: 120 } }}
              />
            )}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            name="email_contacto"
            control={control}
            rules={{
              required: "Ingresa tu correo electrónico.",
              maxLength: { value: 150, message: "Máximo 150 caracteres." },
            }}
            render={({ field }) => (
              <TextField
                {...field}
                label="Correo electrónico"
                type="email"
                autoComplete="email"
                required
                fullWidth
                error={Boolean(errors.email_contacto)}
                helperText={errors.email_contacto?.message}
                slotProps={{ htmlInput: { maxLength: 150 } }}
              />
            )}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            name="telefono_contacto"
            control={control}
            rules={{
              maxLength: { value: 30, message: "Máximo 30 caracteres." },
            }}
            render={({ field }) => (
              <TextField
                {...field}
                label="Teléfono"
                type="tel"
                autoComplete="tel"
                fullWidth
                placeholder="+58 (412) 000-0000"
                error={Boolean(errors.telefono_contacto)}
                helperText={errors.telefono_contacto?.message}
                slotProps={{ htmlInput: { maxLength: 30 } }}
              />
            )}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            name="asunto"
            control={control}
            rules={{
              required: "Indica el asunto de tu consulta.",
              minLength: { value: 4, message: "Debe tener al menos 4 caracteres." },
              maxLength: { value: 120, message: "Máximo 120 caracteres." },
            }}
            render={({ field }) => (
              <TextField
                {...field}
                label="Asunto"
                required
                fullWidth
                error={Boolean(errors.asunto)}
                helperText={errors.asunto?.message}
                slotProps={{ htmlInput: { minLength: 4, maxLength: 120 } }}
              />
            )}
          />
        </Grid>

        <Grid size={12}>
          <Controller
            name="mensaje"
            control={control}
            rules={{
              required: "Escribe tu mensaje.",
              minLength: { value: 10, message: "Debe tener al menos 10 caracteres." },
              maxLength: { value: MAX_MESSAGE, message: `Máximo ${MAX_MESSAGE} caracteres.` },
            }}
            render={({ field }) => (
              <TextField
                {...field}
                label="Mensaje"
                required
                fullWidth
                multiline
                minRows={6}
                error={Boolean(errors.mensaje)}
                helperText={errors.mensaje?.message ?? `${mensajeValue.length}/${MAX_MESSAGE} caracteres`}
                slotProps={{ htmlInput: { minLength: 10, maxLength: MAX_MESSAGE } }}
              />
            )}
          />
        </Grid>

        {feedback && (
          <Grid size={12}>
            <Alert severity="success" role="status">
              {feedback.msg}
              {feedback.codigo ? ` Código de seguimiento: ${feedback.codigo}.` : ""}
            </Alert>
          </Grid>
        )}

        {submitError && (
          <Grid size={12}>
            <Alert severity="error" role="alert">
              {submitError}
            </Alert>
          </Grid>
        )}

        <Grid size={12} sx={{ display: "flex", justifyContent: "flex-end" }}>
          <Button type="submit" variant="contained" size="large" disabled={isLoading} endIcon={<SendOutlinedIcon />}>
            {isLoading ? "Enviando..." : "Enviar mensaje"}
          </Button>
        </Grid>
      </Grid>
    </form>
  );
}
