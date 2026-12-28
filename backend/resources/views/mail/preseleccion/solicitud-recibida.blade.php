@extends('mail.layouts.gedure')

@section('subject', 'Solicitud de preselección recibida · '.$codigo)
@section('preheader', 'Conserva tu código '.$codigo.' para consultar el estado de tu solicitud.')
@section('title', 'Solicitud recibida')

@section('content')
  <p style="margin:0 0 16px;">
    Hola, {{ $representanteNombre }}:
  </p>

  <p class="gd-muted" style="margin:0 0 16px; color:#4B5563;">
    Hemos recibido correctamente la solicitud de preselección para <strong>{{ $aspiranteNombre }}</strong> en <strong>{{ $gradoNombre }}</strong> ({{ $convocatoriaTitulo }}).
  </p>

  <p style="margin:0 0 20px; font-size:18px;">
    Código de seguimiento: <strong>{{ $codigo }}</strong>
  </p>

  <p class="gd-muted" style="margin:0 0 24px; color:#4B5563;">
    Conserva este código. Podrás consultar el avance de tu solicitud junto con tu número de cédula en cualquier momento.
  </p>

  <p style="margin:0 0 8px;">
    <a href="{{ $urlConsulta }}" style="display:inline-block; background:#1D4ED8; color:#FFFFFF; text-decoration:none; font-weight:600; padding:12px 20px; border-radius:6px;">
      Consultar mi solicitud
    </a>
  </p>
@endsection
