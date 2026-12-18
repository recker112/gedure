<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>Boleta · {{ $estudiante['nombre_completo'] }}</title>
    @include('documentos.boletas._estilos')
</head>
<body>
    @include('documentos.boletas._encabezado')

    <div class="section-title">Rendimiento académico (escala 1–20 · mínima aprobatoria 10)</div>

    <table class="grades">
        <thead>
            <tr>
                <th class="left" style="width: 34%;">Área de formación / Materia</th>
                <th style="width: 8%;">1.º Lapso</th>
                <th style="width: 8%;">2.º Lapso</th>
                <th style="width: 8%;">3.º Lapso</th>
                <th style="width: 9%;">Prom.</th>
                <th style="width: 11%;">Revisión</th>
                <th style="width: 9%;">Def.</th>
                <th style="width: 13%;">Estado</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($notas['filas'] as $fila)
                @php
                    $revTexto = '—';
                    if ($fila['revision_f1'] !== null || $fila['revision_f2'] !== null) {
                        $partes = [];
                        if ($fila['revision_f1'] !== null) { $partes[] = 'F1: '.str_pad((string) $fila['revision_f1'], 2, '0', STR_PAD_LEFT); }
                        if ($fila['revision_f2'] !== null) { $partes[] = 'F2: '.str_pad((string) $fila['revision_f2'], 2, '0', STR_PAD_LEFT); }
                        $revTexto = implode(' / ', $partes);
                    }
                @endphp
                <tr>
                    <td class="left">
                        {{ $fila['materia'] }}
                        @if ($fila['es_pasantia'])
                            <span style="font-size: 7.5px; color: #1E44B8;">(Pasantía)</span>
                        @endif
                    </td>
                    <td class="{{ $fila['l1'] === null ? 'nota-muted' : ($fila['l1'] >= 10 ? 'nota-ok' : 'nota-fail') }}">
                        {{ $fila['l1'] !== null ? str_pad((string) $fila['l1'], 2, '0', STR_PAD_LEFT) : '—' }}
                    </td>
                    <td class="{{ $fila['l2'] === null ? 'nota-muted' : ($fila['l2'] >= 10 ? 'nota-ok' : 'nota-fail') }}">
                        {{ $fila['l2'] !== null ? str_pad((string) $fila['l2'], 2, '0', STR_PAD_LEFT) : '—' }}
                    </td>
                    <td class="{{ $fila['l3'] === null ? 'nota-muted' : ($fila['l3'] >= 10 ? 'nota-ok' : 'nota-fail') }}">
                        {{ $fila['l3'] !== null ? str_pad((string) $fila['l3'], 2, '0', STR_PAD_LEFT) : '—' }}
                    </td>
                    <td class="{{ $fila['promedio'] === null ? 'nota-muted' : '' }}">
                        {{ $fila['promedio'] !== null ? str_pad((string) $fila['promedio'], 2, '0', STR_PAD_LEFT) : '—' }}
                    </td>
                    <td class="{{ $revTexto === '—' ? 'nota-muted' : '' }}" style="font-size: 8px;">
                        {{ $revTexto }}
                    </td>
                    <td class="{{ $fila['definitiva'] === null ? 'nota-muted' : ($fila['aprobada'] ? 'nota-ok' : 'nota-fail') }}">
                        {{ $fila['definitiva'] !== null ? str_pad((string) $fila['definitiva'], 2, '0', STR_PAD_LEFT) : '—' }}
                    </td>
                    <td>
                        @if ($fila['aprobada'] === true)
                            <span class="badge-estado badge-ok">Aprobada</span>
                        @elseif ($fila['aprobada'] === false)
                            <span class="badge-estado badge-fail">Reprobada</span>
                        @else
                            <span class="badge-estado badge-neutral">En curso</span>
                        @endif
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="8" class="nota-muted">No hay materias registradas en el pensum de este grado.</td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <table class="resumen-strip">
        <tr>
            <td>
                <span class="ficha-label">Prom. 1.º Lapso</span>
                <span class="resumen-num">{{ $notas['promedios_lapso'][1] !== null ? number_format($notas['promedios_lapso'][1], 2) : '—' }}</span>
            </td>
            <td>
                <span class="ficha-label">Prom. 2.º Lapso</span>
                <span class="resumen-num">{{ $notas['promedios_lapso'][2] !== null ? number_format($notas['promedios_lapso'][2], 2) : '—' }}</span>
            </td>
            <td>
                <span class="ficha-label">Prom. 3.º Lapso</span>
                <span class="resumen-num">{{ $notas['promedios_lapso'][3] !== null ? number_format($notas['promedios_lapso'][3], 2) : '—' }}</span>
            </td>
            @if ($academico['lapso_hasta'] === 3)
                <td>
                    <span class="ficha-label">Prom. Anual</span>
                    <span class="resumen-num">{{ $notas['promedio_general'] !== null ? number_format($notas['promedio_general'], 2) : '—' }}</span>
                </td>
                <td>
                    <span class="ficha-label">Aprobadas / Reprobadas</span>
                    <span class="resumen-num">{{ $notas['aprobadas'] }} / {{ $notas['reprobadas'] }}</span>
                </td>
            @endif
        </tr>
    </table>

    @if (!empty($pendientes))
        <div class="section-title">Materias pendientes</div>
        <table class="grades">
            <thead>
                <tr>
                    <th class="left" style="width: 45%;">Materia pendiente</th>
                    <th style="width: 35%;">Momentos evaluados</th>
                    <th style="width: 20%;">Estado</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($pendientes as $mp)
                    <tr>
                        <td class="left">{{ $mp['materia'] }}</td>
                        <td>
                            @if (!empty($mp['momentos']))
                                {{ collect($mp['momentos'])->map(fn ($m) => "M{$m['momento']}: ".str_pad((string) $m['nota'], 2, '0', STR_PAD_LEFT))->implode(' · ') }}
                            @else
                                <span class="nota-muted">Sin momentos registrados</span>
                            @endif
                        </td>
                        <td>
                            @if ($mp['estado'] === 'aprobada')
                                <span class="badge-estado badge-ok">Aprobada</span>
                            @elseif ($mp['estado'] === 'reprobada')
                                <span class="badge-estado badge-fail">Reprobada</span>
                            @else
                                <span class="badge-estado badge-neutral">Pendiente</span>
                            @endif
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif

    @include('documentos.boletas._firmas')
</body>
</html>
