<?php

// Títulos de la bitácora (App\Enums\Usuarios\TipoActividad::title). Las claves
// son los valores estables de `actividades.tipo`; un tipo con variantes es un
// array por `meta.cambio` con su `default`. Los marcadores salen de `meta`.
return [
    'cuenta_creada' => 'Cuenta creada',
    'activacion_enviada' => 'Enlace de activación enviado',
    'cuenta_activada' => 'Cuenta activada',
    'login' => 'Inició sesión',
    'datos_actualizados' => 'Datos actualizados',
    'correo_cambiado' => 'Correo cambiado',
    'contrasena_cambiada' => 'Contraseña cambiada',
    'rol_cambiado' => [
        'agregado' => 'Rol :rol asignado',
        'quitado' => 'Rol :rol retirado',
        'default' => 'Roles cambiados',
    ],
    'permiso_agregado' => 'Permiso :permiso concedido',
    'permiso_quitado' => 'Permiso :permiso retirado',
    'suspension' => 'Cuenta suspendida',
    'reactivacion' => 'Cuenta reactivada',
    'baja' => 'Cuenta dada de baja',
    'restauracion' => 'Cuenta restaurada',
    'sesiones_cerradas' => 'Sesiones cerradas',
    'estudiante_vinculado' => 'Estudiante :nombre vinculado',
    'estudiante_desvinculado' => 'Estudiante :nombre desvinculado',
    'importado' => 'Importado desde un archivo',
    'monedero_ajustado' => [
        'credito' => 'Crédito manual en monedero por $:monto',
        'debito' => 'Débito manual en monedero por $:monto',
        'default' => 'Ajuste manual en monedero por $:monto',
    ],
    'monedero_transferencia' => [
        'salida' => 'Transferencia enviada por $:monto a :contraparte',
        'entrada' => 'Transferencia recibida por $:monto de :contraparte',
        'default' => 'Transferencia de monedero por $:monto',
    ],
    'pago_verificado' => [
        'automatica' => 'Pago ref. :referencia verificado automáticamente por Bs. :monto',
        'manual' => 'Pago ref. :referencia verificado manualmente por Bs. :monto',
        'default' => 'Pago ref. :referencia verificado por Bs. :monto',
    ],
    'pago_rechazado' => 'Pago ref. :referencia rechazado',
];
