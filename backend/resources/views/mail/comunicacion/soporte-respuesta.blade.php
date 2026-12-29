@extends('mail.layouts.gedure')

@section('subject', 'Re: '.$asunto.' ('.$codigo.')')
@section('preheader', 'Respuesta a tu consulta '.$codigo.' en el C.E.P. La Candelaria.')
@section('title', 'Respuesta a tu consulta')

@section('content')
  <p class="gd-muted" style="margin:0 0 16px; color:#4B5563;">
    Hola, {{ $nombreContacto }}. Hemos respondido a tu mensaje <strong>{{ $asunto }}</strong> (referencia <strong>{{ $codigo }}</strong>):
  </p>

  <div style="margin:0 0 24px; padding:16px; background:#F3F4F6; border-left:4px solid #1D4ED8; border-radius:4px; color:#111827; white-space:pre-line;">{{ $respuesta }}</div>

  <p class="gd-muted" style="margin:0; color:#4B5563;">
    Si necesitas ampliar la información, puedes escribirnos nuevamente desde el formulario de contacto.
  </p>
@endsection
