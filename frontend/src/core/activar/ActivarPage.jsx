/**
 * React Router
 */
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";

/**
 * RHF
 */
import { FormProvider, useController, useForm, useFormContext } from "react-hook-form";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import FormHelperText from "@mui/material/FormHelperText";
import InputLabel from "@mui/material/InputLabel";
import Link from "@mui/material/Link";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

/**
 * Components
 */
import { InputHook, InputPasswordHook } from "../../components/form/inputs";
import {
  REQUIRED,
  newPasswordRules,
  normalizeDireccion,
  normalizeTelefono,
  requiredDireccionRules,
  requiredTelefonoRules,
} from "../../components/form/rules";
import LoadError from "../../components/ui/LoadError";
import useTitleHook from "../../hooks/utils/useTitleHook";
import HeaderLogin from "../login/HeaderLogin";

/**
 * Redux
 */
import { useActivarCuentaMutation, useGetActivacionQuery } from "../../store/services/auth/AuthApi";

function SexoSelect({ disabled }) {
  const { control } = useFormContext();
  const {
    field,
    fieldState: { invalid, error },
  } = useController({
    name: "sexo",
    control,
    defaultValue: "",
    rules: { required: REQUIRED },
  });

  return (
    <FormControl fullWidth error={invalid} disabled={disabled} required>
      <InputLabel id="activar-sexo-label">Sexo</InputLabel>
      <Select labelId="activar-sexo-label" label="Sexo" {...field} value={field.value ?? ""}>
        <MenuItem value="F">Femenino</MenuItem>
        <MenuItem value="M">Masculino</MenuItem>
      </Select>
      {error && <FormHelperText>{error.message}</FormHelperText>}
    </FormControl>
  );
}

function InvalidLinkView({ status, message }) {
  const isGone = status === 410;
  const fallbackMsg = isGone
    ? "Este enlace de activación ya no está disponible."
    : "El enlace de activación no es válido.";

  return (
    <Stack spacing={3}>
      <HeaderLogin
        primaryText={isGone ? "Enlace no disponible" : "Enlace no válido"}
        secondaryText="No es posible activar la cuenta con esta dirección."
      />
      <Alert severity={isGone ? "warning" : "error"}>{message || fallbackMsg}</Alert>
      <Button component={RouterLink} to="/auth" variant="contained" size="large" fullWidth>
        Ir a iniciar sesión
      </Button>
      <Link component={RouterLink} to="/auth/forgot-password" variant="body2" sx={{ alignSelf: "center" }}>
        ¿Necesitas recuperar tu contraseña?
      </Link>
    </Stack>
  );
}

/**
 * Pantalla pública de activación (`/auth/activar/:token`, bajo `LoginLayout` y
 * `NoSeeAuth`): verifica el enlace y permite a la persona invitada completar
 * sus datos de contacto (`telefono`, `sexo`, `direccion`) y elegir su primera
 * contraseña. No abre sesión: tras activar lleva a `/auth`.
 */
export default function ActivarPage() {
  useTitleHook("Activar cuenta");
  const { token = "" } = useParams();
  const navigate = useNavigate();

  const { data, isLoading, isError, error, refetch } = useGetActivacionQuery(token, { skip: !token });
  const [activarCuenta, { isLoading: isActivating, error: submitError }] = useActivarCuentaMutation();

  const methods = useForm({
    defaultValues: {
      telefono: "",
      sexo: "",
      direccion: "",
      password: "",
      password_confirmation: "",
    },
  });

  if (!token) {
    return <InvalidLinkView status={404} />;
  }

  if (isLoading) {
    return (
      <Stack spacing={2.5} aria-busy="true" aria-label="Verificando enlace de activación">
        <Skeleton width={200} height={36} />
        <Skeleton width="90%" height={22} />
        <Skeleton height={56} sx={{ mt: 1 }} />
        <Skeleton height={56} />
        <Skeleton height={56} />
        <Skeleton height={44} />
      </Stack>
    );
  }

  const terminalError =
    (isError && (error?.status === 404 || error?.status === 410) && error) ||
    ((submitError?.status === 404 || submitError?.status === 410) && submitError);

  if (terminalError) {
    return <InvalidLinkView status={terminalError.status} message={terminalError.data?.msg} />;
  }

  if (isError || !data) {
    return (
      <Stack spacing={2.5}>
        <HeaderLogin primaryText="Activar cuenta" />
        <LoadError
          dense
          title="No se pudo verificar el enlace"
          text={error?.data?.msg || "Revisa tu conexión e inténtalo de nuevo."}
          onRetry={refetch}
        />
        <Link component={RouterLink} to="/auth" variant="body2" sx={{ alignSelf: "center" }}>
          Volver a iniciar sesión
        </Link>
      </Stack>
    );
  }

  const onSubmit = (values) => {
    activarCuenta({
      token,
      body: {
        telefono: normalizeTelefono(values.telefono),
        sexo: values.sexo,
        direccion: normalizeDireccion(values.direccion),
        password: values.password,
        password_confirmation: values.password_confirmation,
      },
      setError: methods.setError,
      callback: () => navigate("/auth", { replace: true }),
    });
  };

  return (
    <>
      <HeaderLogin
        primaryText="Activar cuenta"
        secondaryText={`Hola, ${data.name}. Completa tus datos y elige una contraseña para activar tu cuenta (${data.email}).`}
      />
      <FormProvider {...methods}>
        <Stack
          component="form"
          aria-label="Activar cuenta"
          noValidate
          onSubmit={methods.handleSubmit(onSubmit)}
          spacing={2.5}
          sx={{ mt: 3 }}
        >
          <input type="text" name="username" autoComplete="username" value={data.email} readOnly hidden />

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <InputHook
              name="telefono"
              label="Teléfono"
              placeholder="0412-1234567"
              autoComplete="tel"
              rules={requiredTelefonoRules}
              disabled={isActivating}
              autoFocus
              fullWidth
            />
            <SexoSelect disabled={isActivating} />
          </Stack>

          <InputHook
            name="direccion"
            label="Dirección"
            placeholder="Ej. Urb. La Montaña, Calle 3, Casa 12, Turmero"
            autoComplete="street-address"
            multiline
            minRows={2}
            rules={requiredDireccionRules}
            disabled={isActivating}
            fullWidth
          />

          <Divider />

          <InputPasswordHook
            name="password"
            label="Contraseña"
            rules={newPasswordRules}
            autoComplete="new-password"
            helperText="Mínimo 8 caracteres, con al menos una letra y un número"
            disabled={isActivating}
            fullWidth
          />
          <InputPasswordHook
            name="password_confirmation"
            label="Repite la contraseña"
            rules={{
              required: REQUIRED,
              validate: (value, { password }) => value === password || "Las contraseñas no coinciden",
            }}
            autoComplete="new-password"
            disabled={isActivating}
            fullWidth
          />
          <Button type="submit" variant="contained" size="large" loading={isActivating} fullWidth>
            Activar cuenta
          </Button>
          <Link component={RouterLink} to="/auth" variant="body2" sx={{ alignSelf: "center" }}>
            Volver a iniciar sesión
          </Link>
        </Stack>
      </FormProvider>
    </>
  );
}
