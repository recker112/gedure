<table class="header-table">
    <tr>
        @if (!empty($plantel['escudo_data_uri']))
            <td class="header-logo">
                <img src="{{ $plantel['escudo_data_uri'] }}" alt="Escudo">
            </td>
        @endif
        <td>
            <div class="plantel-nombre">{{ $plantel['nombre'] }}</div>
            <div class="plantel-meta">
                @if (!empty($plantel['codigo_dea']))
                    Código DEA: <strong>{{ $plantel['codigo_dea'] }}</strong>
                @endif
                @if (!empty($plantel['rif']))
                    @if (!empty($plantel['codigo_dea'])) · @endif
                    RIF: <strong>{{ $plantel['rif'] }}</strong>
                @endif
                @if (!empty($plantel['zona_educativa']))
                    · {{ $plantel['zona_educativa'] }}
                @endif
            </div>
            @if (!empty($plantel['direccion']) || !empty($plantel['telefono']))
                <div class="plantel-meta">
                    {{ $plantel['direccion'] }}
                    @if (!empty($plantel['direccion']) && !empty($plantel['telefono'])) · @endif
                    @if (!empty($plantel['telefono'])) Tel.: {{ $plantel['telefono'] }} @endif
                </div>
            @endif
        </td>
        <td class="doc-badge">
            <div class="doc-title">Boletín Informativo</div>
            <div class="doc-subtitle">Periodo {{ $academico['periodo'] }}</div>
            <div class="doc-subtitle"><strong>{{ $academico['etiqueta_corte'] }}</strong></div>
        </td>
    </tr>
</table>

<table class="ficha">
    <tr>
        <td style="width: 48%;">
            <span class="ficha-label">Estudiante</span>
            <span class="ficha-value">{{ $estudiante['nombre_completo'] }}</span>
        </td>
        <td style="width: 22%;">
            <span class="ficha-label">Cédula</span>
            <span class="ficha-value">{{ $estudiante['cedula'] }}</span>
        </td>
        <td style="width: 15%;">
            <span class="ficha-label">N.º Lista</span>
            <span class="ficha-value">{{ $estudiante['numero_lista'] ?? '—' }}</span>
        </td>
        <td style="width: 15%;">
            <span class="ficha-label">Sección</span>
            <span class="ficha-value">{{ $academico['seccion'] }}</span>
        </td>
    </tr>
    <tr>
        <td>
            <span class="ficha-label">Plan de estudio / Mención</span>
            <span class="ficha-value">
                {{ $academico['plan'] }}
                @if (!empty($academico['codigo_ministerio']))
                    ({{ $academico['codigo_ministerio'] }})
                @endif
            </span>
        </td>
        <td>
            <span class="ficha-label">Grado / Año</span>
            <span class="ficha-value">{{ $academico['grado'] }}</span>
        </td>
        <td colspan="2">
            <span class="ficha-label">Docente guía</span>
            <span class="ficha-value">{{ $academico['docente_guia'] ?? 'Sin asignar' }}</span>
        </td>
    </tr>
</table>
