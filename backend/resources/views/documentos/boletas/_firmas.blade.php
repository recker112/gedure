@if (!empty($observacion))
    <div class="section-title">Observaciones institucionales</div>
    <div class="box">{{ $observacion }}</div>
@endif

<div class="firmas-wrap">
    <table class="firmas-table">
        <tr>
            <td>
                <div class="firma-linea">{{ $plantel['director_nombre'] ?: 'Dirección' }}</div>
                <div class="firma-cargo">
                    Director(a)
                    @if (!empty($plantel['director_cedula']))
                        · {{ $plantel['director_cedula'] }}
                    @endif
                </div>
            </td>
            <td>
                <div class="firma-linea">{{ $plantel['coordinador_evaluacion_nombre'] ?: ($academico['docente_guia'] ?: 'Control de Estudio') }}</div>
                <div class="firma-cargo">
                    @if (!empty($plantel['coordinador_evaluacion_nombre']))
                        Coord. de Evaluación
                        @if (!empty($plantel['coordinador_evaluacion_cedula']))
                            · {{ $plantel['coordinador_evaluacion_cedula'] }}
                        @endif
                    @else
                        Docente Guía / Evaluación
                    @endif
                </div>
            </td>
            <td>
                <div class="firma-linea">Representante</div>
                <div class="firma-cargo">Firma y fecha de recibido</div>
            </td>
        </tr>
    </table>

    <table class="footer-meta">
        <tr>
            <td>Emitida por Gedure · {{ $plantel['nombre_corto'] }}</td>
            <td>Fecha de emisión: {{ $fecha_emision }} · Control: {{ $codigo_control }}</td>
        </tr>
    </table>
</div>
