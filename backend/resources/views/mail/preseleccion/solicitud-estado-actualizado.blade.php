@extends('mail.layouts.gedure')

@section('subject', 'Actualización de preselección · '.$codigo)
@section('preheader', 'La solicitud '.$codigo.' pasó al estado '.$estadoLabel.'.')
@section('title', 'Actualización de preselección')

@section('content')
  <p style="margin:0 0 16px;">
    Hola, {{ $representanteNombre }}:
  </p>

  <p class="gd-muted" style="margin:0 0 16px; color:#4B5563;">
    Te informamos que la solicitud de preselección <strong>{{ $codigo }}</strong> para <strong>{{ $aspiranteNombre }}</strong> ({{ $gradoNombre }} · {{ $convocatoriaTitulo }}) cambió al estado <strong>{{ $estadoLabel }}</strong>.
  </p>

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
