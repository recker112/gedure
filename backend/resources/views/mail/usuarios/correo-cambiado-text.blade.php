C.E.P. La Candelaria · Gedure · El correo de tu cuenta ha cambiado

@if ($propio)
Hola, {{ $name }}. El correo de tu cuenta de Gedure cambió a {{ $nuevo }}. A partir de ahora los códigos de acceso llegarán a esa dirección, no a esta.

Se cerraron tus demás sesiones abiertas.

¿No fuiste tú? Contacta con la administración del C.E.P. La Candelaria cuanto antes para que revise tu cuenta.
@else
Hola, {{ $name }}. La administración del C.E.P. La Candelaria cambió el correo de tu cuenta de Gedure a {{ $nuevo }}. A partir de ahora los códigos de acceso llegarán a esa dirección, no a esta.

Se cerraron todas tus sesiones abiertas.

¿No lo sabías? Contacta con la administración del C.E.P. La Candelaria cuanto antes para que revise tu cuenta.
@endif

--
Este es un mensaje automático; por favor, no respondas a este correo.
© {{ date('Y') }} C.E.P. La Candelaria · Gedure
