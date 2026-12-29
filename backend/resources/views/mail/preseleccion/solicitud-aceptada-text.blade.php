C.E.P. La Candelaria · Gedure · Solicitud aceptada

Hola, {{ $representanteNombre }}:

Nos complace informarte que la solicitud de preselección {{ $codigo }} para {{ $aspiranteNombre }} ha sido aceptada en {{ $gradoNombre }}@if ($seccionNombre) (sección {{ $seccionNombre }})@endif ({{ $convocatoriaTitulo }}).

@if ($cuentaNueva && $activacionEnviada)
Hemos creado tu cuenta de representante en Gedure. Recibirás otro correo con el enlace para activar tu acceso y definir tu contraseña.
@elseif ($cuentaNueva)
Hemos creado tu cuenta de representante en Gedure. El plantel te indicará cuándo recibirás el enlace de activación.
@else
Ya puedes ingresar a Gedure con tu cuenta habitual para consultar la información de tu estudiante.
@endif

@if ($mensajeRepresentante)
{{ $mensajeRepresentante }}

@endif
Accede a Gedure en:
{{ $urlAcceso }}

--
Este es un mensaje automático; por favor, no respondas a este correo.
© {{ date('Y') }} C.E.P. La Candelaria · Gedure
