@extends('mail.layouts.gedure')

@section('subject', $titulo)
@section('preheader', $resumen)
@section('title', $titulo)

@section('content')
  @if ($prioridad === 'urgente')
    @include('mail.partials.alert', [
      'severity' => 'error',
      'title' => 'Comunicado urgente',
      'body' => 'Te recomendamos leer este comunicado completo en la cartelera de Gedure.',
    ])
  @elseif ($prioridad === 'importante')
    @include('mail.partials.alert', [
      'severity' => 'warning',
      'title' => 'Comunicado importante',
      'body' => 'Este aviso requiere tu atención.',
    ])
  @endif

  <p class="gd-muted" style="margin:0 0 24px; color:#4B5563; white-space:pre-line;">
    {{ $resumen }}
  </p>

  <p style="margin:0 0 8px;">
    <a href="{{ $url }}" style="display:inline-block; background:#1D4ED8; color:#FFFFFF; text-decoration:none; font-weight:600; padding:12px 20px; border-radius:6px;">
      Ver comunicado completo
    </a>
  </p>
@endsection
