U.E.P. La Candelaria · Gedure · Actualización de preselección

Hola, {{ $representanteNombre }}:

Te informamos que la solicitud de preselección {{ $codigo }} para {{ $aspiranteNombre }} ({{ $gradoNombre }} · {{ $convocatoriaTitulo }}) cambió al estado {{ $estadoLabel }}.

@if ($mensajeRepresentante)
{{ $mensajeRepresentante }}

@endif
Consulta tu solicitud en:
{{ $urlConsulta }}

--
Este es un mensaje automático; por favor, no respondas a este correo.
© {{ date('Y') }} U.E.P. La Candelaria · Gedure
