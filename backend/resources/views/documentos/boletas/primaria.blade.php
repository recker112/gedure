<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>Boleta · {{ $estudiante['nombre_completo'] }}</title>
    @include('documentos.boletas._estilos')
</head>
<body>
    @include('documentos.boletas._encabezado')

    <div class="section-title">Resumen cualitativo por área (escala literal A–E)</div>

    <table class="grades">
        <thead>
            <tr>
                <th class="left" style="width: 58%;">Área de formación</th>
                <th style="width: 14%;">1.º Lapso</th>
                <th style="width: 14%;">2.º Lapso</th>
                <th style="width: 14%;">3.º Lapso</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($notas['filas'] as $fila)
                <tr>
                    <td class="left">{{ $fila['materia'] }}</td>
                    <td>
                        @if ($fila['l1'] !== null)
                            <span class="literal-pill">{{ $fila['l1'] }}</span>
                        @else
                            <span class="nota-muted">—</span>
                        @endif
                    </td>
                    <td>
                        @if ($fila['l2'] !== null)
                            <span class="literal-pill">{{ $fila['l2'] }}</span>
                        @else
                            <span class="nota-muted">—</span>
                        @endif
                    </td>
                    <td>
                        @if ($fila['l3'] !== null)
                            <span class="literal-pill">{{ $fila['l3'] }}</span>
                        @else
                            <span class="nota-muted">—</span>
                        @endif
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="4" class="nota-muted">No hay áreas registradas en el pensum de este grado.</td>
                </tr>
            @endforelse
        </tbody>
    </table>

    @foreach ($notas['informes_por_lapso'] as $numLapso => $informes)
        @if (!empty($informes))
            <div class="section-title">Informe descriptivo · {{ $numLapso }}.º Lapso</div>
            <div class="box">
                @foreach ($informes as $item)
                    <div class="informe-item">
                        <div class="informe-head">
                            {{ $item['materia'] }}
                            @if (!empty($item['literal']))
                                — <span class="literal-pill">{{ $item['literal'] }}</span>
                            @endif
                        </div>
                        <div>{{ $item['descripcion'] ?: 'Sin descripción registrada.' }}</div>
                    </div>
                @endforeach
            </div>
        @endif
    @endforeach

    @if (!empty($notas['final_anual']))
        <div class="section-title">Calificación final anual</div>
        <div class="box box-highlight">
            <div class="informe-head">
                Literal final confirmado:
                <span class="literal-pill">{{ $notas['final_anual']['literal'] }}</span>
                — {{ $notas['final_anual']['descripcion_literal'] }}
            </div>
            <div style="margin-top: 4px;">{{ $notas['final_anual']['apreciacion_final'] }}</div>
        </div>
    @endif

    @if (!empty($leyenda_literales))
        <table class="leyenda">
            <tr>
                @foreach ($leyenda_literales as $ley)
                    <td><strong>{{ $ley['literal'] }}:</strong> {{ $ley['descripcion'] }}</td>
                @endforeach
            </tr>
        </table>
    @endif

    @include('documentos.boletas._firmas')
</body>
</html>
