U.E.P. La Candelaria · Gedure · {{ $titulo }}

@if ($prioridad === 'urgente')
[URGENTE]
@elseif ($prioridad === 'importante')
[IMPORTANTE]
@endif
{{ $resumen }}

Ver comunicado completo en Gedure:
{{ $url }}

--
Este es un mensaje automático; por favor, no respondas a este correo.
© {{ date('Y') }} U.E.P. La Candelaria · Gedure
