@extends('mail.layouts.gedure')

@section('subject', 'Resultado de preselección · '.$codigo)
@section('preheader', 'Actualización sobre la solicitud de preselección '.$codigo.'.')
@section('title', 'Resultado de preselección')

@section('content')
  <p style="margin:0 0 16px;">
    Hola, {{ $representanteNombre }}:
  </p>

  <p class="gd-muted" style="margin:0 0 16px; color:#4B5563;">
    Te informamos que la solicitud de preselección <strong>{{ $codigo }}</strong> para <strong>{{ $aspiranteNombre }}</strong> ({{ $gradoNombre }} · {{ $convocatoriaTitulo }}) no pudo ser aprobada en esta oportunidad.
  </p>

  <p class="gd-muted" style="margin:0 0 24px; color:#4B5563; white-space:pre-line;">
    {{ $mensajeRepresentante }}
  </p>

  <p style="margin:0 0 8px;">
    <a href="{{ $urlConsulta }}" style="display:inline-block; background:#1D4ED8; color:#FFFFFF; text-decoration:none; font-weight:600; padding:12px 20px; border-radius:6px;">
      Consultar mi solicitud
    </a>
  </p>
@endsection
