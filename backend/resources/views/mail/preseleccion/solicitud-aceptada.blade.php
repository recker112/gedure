@extends('mail.layouts.gedure')

@section('subject', 'Solicitud aceptada · Preselección '.$codigo)
@section('preheader', 'La solicitud '.$codigo.' de '.$aspiranteNombre.' ha sido aceptada.')
@section('title', 'Solicitud aceptada')

@section('content')
  <p style="margin:0 0 16px;">
    Hola, {{ $representanteNombre }}:
  </p>

  <p class="gd-muted" style="margin:0 0 16px; color:#4B5563;">
    Nos complace informarte que la solicitud de preselección <strong>{{ $codigo }}</strong> para <strong>{{ $aspiranteNombre }}</strong> ha sido <strong>aceptada</strong> en <strong>{{ $gradoNombre }}</strong>@if ($seccionNombre) (sección <strong>{{ $seccionNombre }}</strong>)@endif ({{ $convocatoriaTitulo }}).
  </p>

  @if ($cuentaNueva && $activacionEnviada)
    <p class="gd-muted" style="margin:0 0 16px; color:#4B5563;">
      Hemos creado tu cuenta de representante en Gedure. Recibirás otro correo con el enlace para activar tu acceso y definir tu contraseña.
    </p>
  @elseif ($cuentaNueva)
    <p class="gd-muted" style="margin:0 0 16px; color:#4B5563;">
      Hemos creado tu cuenta de representante en Gedure. El plantel te indicará cuándo recibirás el enlace de activación.
    </p>
  @else
    <p class="gd-muted" style="margin:0 0 16px; color:#4B5563;">
      Ya puedes ingresar a Gedure con tu cuenta habitual para consultar la información de tu estudiante.
    </p>
  @endif

  @if ($mensajeRepresentante)
    <p class="gd-muted" style="margin:0 0 24px; color:#4B5563; white-space:pre-line;">
      {{ $mensajeRepresentante }}
    </p>
  @endif

  <p style="margin:0 0 8px;">
    <a href="{{ $urlAcceso }}" style="display:inline-block; background:#1D4ED8; color:#FFFFFF; text-decoration:none; font-weight:600; padding:12px 20px; border-radius:6px;">
      Ir a Gedure
    </a>
  </p>
@endsection
