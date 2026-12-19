<?php

return [
    'configuracion_actualizada' => 'Configuración financiera actualizada.',

    'tasa_registrada' => 'Tasa de cambio registrada correctamente.',
    'tasa_sincronizada' => 'Tasa del BCV sincronizada correctamente.',
    'tasa_manual_conservada' => 'Ya existe una tasa manual registrada para esa fecha; se conservó sin cambios.',
    'tasa_sincronizacion_error' => 'No se pudo obtener la tasa oficial del BCV ni del proveedor de respaldo.',
    'tasa_invalida' => 'El valor de la tasa debe ser mayor que cero y tener hasta 4 decimales.',

    'concepto_creado' => 'Concepto de cobro creado correctamente.',
    'concepto_actualizado' => 'Concepto de cobro actualizado correctamente.',
    'concepto_no_encontrado' => 'No se encontró el concepto de cobro solicitado.',
    'concepto_nivel_incompatible' => 'El nivel seleccionado no coincide con el nivel del plan de estudio.',
    'monto_invalido' => 'El monto debe ser mayor que cero y tener hasta 2 decimales.',

    'monedero_ajuste_registrado' => 'Ajuste de monedero registrado correctamente.',
    'monedero_transferencia_realizada' => 'Transferencia realizada correctamente.',
    'monedero_saldo_insuficiente' => 'Saldo insuficiente en el monedero.',
    'monedero_cuenta_no_encontrada' => 'No se encontró la cuenta solicitada.',
    'monedero_cuenta_inactiva' => 'La cuenta seleccionada está suspendida o dada de baja.',
    'monedero_misma_cuenta' => 'La cuenta de origen y la de destino deben ser distintas.',
    'monedero_tasa_requerida' => 'Se requiere una tasa BCV vigente o indicada para acreditar montos en bolívares.',
    'monedero_monto_requerido' => 'Debes indicar el monto a ajustar.',
    'monedero_ajuste_ves_invalido' => 'En débitos manuales el monto debe expresarse en dólares (USD).',
];
