<?php

namespace App\Services\Documentos;

use App\Http\Resources\Documentos\ConfiguracionPlantelResource;
use App\Models\Documentos\ConfiguracionPlantel;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/**
 * Gestión de la configuración institucional del plantel y su escudo
 * (docs/fases/fase-4-documentos.md §3.1 y §7.1).
 */
class PlantelService
{
    private const RUTA_ESCUDO = 'documentos/plantel/escudo.png';

    private const MAX_LADO_PX = 600;

    public function obtener(): ConfiguracionPlantel
    {
        return ConfiguracionPlantel::actual()->load(ConfiguracionPlantelResource::RELACIONES);
    }

    /** @param array<string, mixed> $datos */
    public function actualizar(User $actor, array $datos): ConfiguracionPlantel
    {
        $plantel = ConfiguracionPlantel::actual();

        $plantel->fill($datos);
        $plantel->actualizada_por = $actor->id;
        $plantel->save();

        return $plantel->fresh(ConfiguracionPlantelResource::RELACIONES) ?? $plantel;
    }

    /**
     * Normaliza la imagen recibida a PNG (máx. 600 px por lado, conservando
     * transparencia) y la almacena en el disco privado `local`.
     */
    public function subirEscudo(User $actor, UploadedFile $archivo): ConfiguracionPlantel
    {
        $contenido = @file_get_contents($archivo->getRealPath() ?: $archivo->path());
        if ($contenido === false || $contenido === '') {
            throw ValidationException::withMessages(['escudo' => [__('documentos.escudo_invalido')]]);
        }

        $png = $this->normalizarAPng($contenido);

        Storage::disk('local')->put(self::RUTA_ESCUDO, $png);

        $plantel = ConfiguracionPlantel::actual();
        $plantel->forceFill([
            'escudo_archivo' => self::RUTA_ESCUDO,
            'actualizada_por' => $actor->id,
        ])->save();

        return $plantel->fresh(ConfiguracionPlantelResource::RELACIONES) ?? $plantel;
    }

    public function restaurarEscudo(User $actor): ConfiguracionPlantel
    {
        $plantel = ConfiguracionPlantel::actual();
        $plantel->borrarEscudoPersonalizado();

        $plantel->forceFill([
            'escudo_archivo' => null,
            'actualizada_por' => $actor->id,
        ])->save();

        return $plantel->fresh(ConfiguracionPlantelResource::RELACIONES) ?? $plantel;
    }

    /** Convierte PNG/JPG/WebP a PNG optimizado usando PHP GD (sin `imagedestroy`). */
    private function normalizarAPng(string $bytes): string
    {
        $origen = @imagecreatefromstring($bytes);
        if ($origen === false) {
            throw ValidationException::withMessages(['escudo' => [__('documentos.escudo_invalido')]]);
        }

        $ancho = imagesx($origen);
        $alto = imagesy($origen);
        $mayor = max($ancho, $alto);

        $destino = $origen;

        if ($mayor > self::MAX_LADO_PX) {
            $escala = self::MAX_LADO_PX / $mayor;
            $nuevoAncho = max(1, (int) round($ancho * $escala));
            $nuevoAlto = max(1, (int) round($alto * $escala));

            $lienzo = imagecreatetruecolor($nuevoAncho, $nuevoAlto);
            imagealphablending($lienzo, false);
            imagesavealpha($lienzo, true);
            $transparente = imagecolorallocatealpha($lienzo, 0, 0, 0, 127);
            imagefilledrectangle($lienzo, 0, 0, $nuevoAncho, $nuevoAlto, $transparente);
            imagecopyresampled($lienzo, $origen, 0, 0, 0, 0, $nuevoAncho, $nuevoAlto, $ancho, $alto);
            $destino = $lienzo;
        } else {
            imagealphablending($destino, false);
            imagesavealpha($destino, true);
        }

        ob_start();
        imagepng($destino, null, 6);
        $png = (string) ob_get_clean();

        if ($png === '') {
            throw ValidationException::withMessages(['escudo' => [__('documentos.escudo_invalido')]]);
        }

        return $png;
    }
}
