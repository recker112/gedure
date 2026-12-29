C.E.P. La Candelaria · Gedure · Cita de entrevista

Hola, {{ $representanteNombre }}:

Te convocamos a una entrevista para la solicitud de preselección {{ $codigo }} de {{ $aspiranteNombre }} ({{ $gradoNombre }} · {{ $convocatoriaTitulo }}).

Fecha y hora: {{ $citaFechaFormateada }}
Lugar: {{ $citaLugar }}

@if ($citaNotas)
Indicaciones:
{{ $citaNotas }}

@endif
@if ($mensajeRepresentante)
{{ $mensajeRepresentante }}

@endif
Consulta tu solicitud en:
{{ $urlConsulta }}

--
Este es un mensaje automático; por favor, no respondas a este correo.
© {{ date('Y') }} C.E.P. La Candelaria · Gedure
