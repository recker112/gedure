@extends('mail.layouts.gedure')

@section('subject', 'Cita de entrevista · Preselección '.$codigo)
@section('preheader', 'Tu entrevista para '.$aspiranteNombre.' ha sido programada para el '.$citaFechaFormateada.'.')
@section('title', 'Cita de entrevista')

@section('content')
  <p style="margin:0 0 16px;">
    Hola, {{ $representanteNombre }}:
  </p>

  <p class="gd-muted" style="margin:0 0 16px; color:#4B5563;">
    Te convocamos a una entrevista para la solicitud de preselección <strong>{{ $codigo }}</strong> de <strong>{{ $aspiranteNombre }}</strong> ({{ $gradoNombre }} · {{ $convocatoriaTitulo }}).
  </p>

  <p style="margin:0 0 8px;">
    <strong>Fecha y hora:</strong> {{ $citaFechaFormateada }}
  </p>
  <p style="margin:0 0 16px;">
    <strong>Lugar:</strong> {{ $citaLugar }}
  </p>

  @if ($citaNotas)
    <p class="gd-muted" style="margin:0 0 16px; color:#4B5563; white-space:pre-line;">
      <strong>Indicaciones:</strong><br>{{ $citaNotas }}
    </p>
  @endif

  @if ($mensajeRepresentante)
    <p class="gd-muted" style="margin:0 0 24px; color:#4B5563; white-space:pre-line;">
      {{ $mensajeRepresentante }}
    </p>
  @endif

  <p style="margin:0 0 8px;">
    <a href="{{ $urlConsulta }}" style="display:inline-block; background:#1D4ED8; color:#FFFFFF; text-decoration:none; font-weight:600; padding:12px 20px; border-radius:6px;">
      Consultar mi solicitud
    </a>
  </p>
@endsection
