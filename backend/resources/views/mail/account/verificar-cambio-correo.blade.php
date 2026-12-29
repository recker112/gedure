@extends('mail.layouts.gedure')

@section('subject', 'Confirma tu nuevo correo electrónico')
@section('preheader', 'Usa este código para confirmar tu nuevo correo en Gedure. Caduca '.$expireAt.'.')
@section('title', 'Confirma tu nuevo correo')

@section('content')
  <p class="gd-muted" style="margin:0; color:#4B5563;">
    Hola, {{ $name }}. Solicitaste cambiar el correo de tu cuenta en Gedure, el sistema del C.E.P. La Candelaria. Ingresa este código en la aplicación para confirmar esta dirección:
  </p>

  @include('mail.partials.code', ['code' => $code, 'expireAt' => $expireAt, 'label' => 'Código de verificación'])

  @include('mail.partials.alert', [
    'severity' => 'warning',
    'title' => '¿No fuiste tú?',
    'body' => 'Ignora este correo: tu dirección no cambiará si no se ingresa este código. Nunca compartas este código con nadie.',
  ])
@endsection
