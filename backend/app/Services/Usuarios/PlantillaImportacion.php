<?php

namespace App\Services\Usuarios;

use App\Enums\Usuarios\Parentesco;
use App\Enums\Usuarios\TipoImportacion;
use App\Models\Usuarios\Importacion;
use App\Services\Usuarios\Importacion\EscritorImportacion;
use App\Services\Usuarios\Importacion\NormalizadorImportacion;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Fuente única de las plantillas de importación (docs/fases/fase-1-usuarios.md
 * §4.7): define el esquema de columnas, alias y fila de ejemplo, y coordina
 * la escritura en streaming (`EscritorImportacion`) y la normalización y
 * validación por fila (`NormalizadorImportacion`).
 */
class PlantillaImportacion
{
    /** Roles permitidos en la importación de personal (nunca owner ni admin). */
    public const ROLES_PERSONAL = NormalizadorImportacion::ROLES_PERSONAL;

    public function __construct(
        private readonly NormalizadorImportacion $normalizador,
        private readonly EscritorImportacion $escritor,
    ) {}

    /**
     * Definición de columnas por tipo de importación.
     *
     * @return list<array{
     *   clave: string,
     *   obligatoria: bool,
     *   texto: bool,
     *   reglas: string,
     *   valores: string,
     *   ejemplo: string,
     *   alias: list<string>
     * }>
     */
    public function columnas(TipoImportacion $tipo): array
    {
        return match ($tipo) {
            TipoImportacion::RepresentantesEstudiantes => [
                [
                    'clave' => 'estudiante_cedula',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => '5 a 12 dígitos, prefijo E opcional para extranjeros (admite cédula escolar)',
                    'valores' => '12345678, 11212345678, E84123456',
                    'ejemplo' => '11212345678',
                    'alias' => ['nced'],
                ],
                [
                    'clave' => 'estudiante_nacionalidad',
                    'obligatoria' => false,
                    'texto' => true,
                    'reglas' => 'Por defecto V si se deja vacío',
                    'valores' => 'V, E',
                    'ejemplo' => 'V',
                    'alias' => [],
                ],
                [
                    'clave' => 'estudiante_nombres',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Texto, máximo 100 caracteres',
                    'valores' => 'Cualquier texto',
                    'ejemplo' => 'Sofía Valentina',
                    'alias' => ['nomalum'],
                ],
                [
                    'clave' => 'estudiante_apellidos',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Texto, máximo 100 caracteres',
                    'valores' => 'Cualquier texto',
                    'ejemplo' => 'Pérez Gómez',
                    'alias' => ['apelalum'],
                ],
                [
                    'clave' => 'estudiante_fecha_nacimiento',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Formato dd/mm/aaaa o fecha de Excel (no futura)',
                    'valores' => 'dd/mm/aaaa',
                    'ejemplo' => '15/03/2012',
                    'alias' => ['fnac'],
                ],
                [
                    'clave' => 'estudiante_sexo',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'F o M (acepta Femenino/Masculino)',
                    'valores' => 'F, M',
                    'ejemplo' => 'F',
                    'alias' => ['sexo'],
                ],
                [
                    'clave' => 'estudiante_direccion',
                    'obligatoria' => false,
                    'texto' => true,
                    'reglas' => 'Texto, máximo 255 caracteres',
                    'valores' => 'Dirección de domicilio',
                    'ejemplo' => 'Av. Bolívar, Casa 12, Sector Centro',
                    'alias' => ['direcc'],
                ],
                [
                    'clave' => 'representante_cedula',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => '5 a 10 dígitos, prefijo E opcional para extranjeros',
                    'valores' => '12345678, E84123456',
                    'ejemplo' => '14567890',
                    'alias' => ['cedrepre'],
                ],
                [
                    'clave' => 'representante_nombre',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Nombre completo, máximo 255 caracteres',
                    'valores' => 'Cualquier texto',
                    'ejemplo' => 'María Elena Gómez',
                    'alias' => [],
                ],
                [
                    'clave' => 'representante_correo',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Correo válido y único por cuenta (obligatorio para crear la cuenta)',
                    'valores' => 'correo@ejemplo.com',
                    'ejemplo' => 'maria.gomez@ejemplo.com',
                    'alias' => ['email'],
                ],
                [
                    'clave' => 'representante_telefono',
                    'obligatoria' => false,
                    'texto' => true,
                    'reglas' => 'Teléfono venezolano (se normaliza a 0412-1234567)',
                    'valores' => '0412-1234567',
                    'ejemplo' => '0412-5551234',
                    'alias' => ['telerepre'],
                ],
                [
                    'clave' => 'representante_sexo',
                    'obligatoria' => false,
                    'texto' => true,
                    'reglas' => 'F o M (acepta Femenino/Masculino)',
                    'valores' => 'F, M',
                    'ejemplo' => 'F',
                    'alias' => ['sexrepre'],
                ],
                [
                    'clave' => 'parentesco',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Relación con el estudiante',
                    'valores' => implode(', ', array_map(fn (Parentesco $p) => $p->value, Parentesco::cases())),
                    'ejemplo' => 'madre',
                    'alias' => ['parentes'],
                ],
                [
                    'clave' => 'principal',
                    'obligatoria' => false,
                    'texto' => true,
                    'reglas' => 'Por defecto no; como mucho un si por estudiante',
                    'valores' => 'si, no',
                    'ejemplo' => 'si',
                    'alias' => [],
                ],
                [
                    'clave' => 'seccion',
                    'obligatoria' => false,
                    'texto' => true,
                    'reglas' => 'Opcional. Código de sección (ej. 3A-TEL) o grado + letra del periodo activo',
                    'valores' => 'Código o grado + letra',
                    'ejemplo' => '',
                    'alias' => ['curso'],
                ],
            ],
            TipoImportacion::Personal => [
                [
                    'clave' => 'cedula',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => '5 a 10 dígitos, prefijo E opcional para extranjeros',
                    'valores' => '12345678, E84123456',
                    'ejemplo' => '16789012',
                    'alias' => ['nced'],
                ],
                [
                    'clave' => 'nombre',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Nombre completo, máximo 255 caracteres',
                    'valores' => 'Cualquier texto',
                    'ejemplo' => 'Carlos Eduardo Rivas',
                    'alias' => [],
                ],
                [
                    'clave' => 'correo',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Correo válido y único por cuenta',
                    'valores' => 'correo@ejemplo.com',
                    'ejemplo' => 'carlos.rivas@ejemplo.com',
                    'alias' => ['email'],
                ],
                [
                    'clave' => 'telefono',
                    'obligatoria' => false,
                    'texto' => true,
                    'reglas' => 'Teléfono venezolano (se normaliza a 0412-1234567)',
                    'valores' => '0412-1234567',
                    'ejemplo' => '0414-5559876',
                    'alias' => [],
                ],
                [
                    'clave' => 'sexo',
                    'obligatoria' => false,
                    'texto' => true,
                    'reglas' => 'F o M (acepta Femenino/Masculino)',
                    'valores' => 'F, M',
                    'ejemplo' => 'M',
                    'alias' => [],
                ],
                [
                    'clave' => 'rol',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Rol a asignar (nunca owner ni admin)',
                    'valores' => implode(', ', self::ROLES_PERSONAL),
                    'ejemplo' => 'profesor',
                    'alias' => [],
                ],
            ],
        };
    }

    /** @return list<string> */
    public function cabeceras(TipoImportacion $tipo): array
    {
        return array_map(fn (array $col) => $col['clave'], $this->columnas($tipo));
    }

    /** @return list<string> */
    public function cabecerasObligatorias(TipoImportacion $tipo): array
    {
        $obligatorias = [];
        foreach ($this->columnas($tipo) as $col) {
            if ($col['obligatoria']) {
                $obligatorias[] = $col['clave'];
            }
        }

        return $obligatorias;
    }

    /** @return array<string, mixed> */
    public function filaEjemploNormalizada(TipoImportacion $tipo): array
    {
        $cruda = [];
        foreach ($this->columnas($tipo) as $col) {
            $cruda[$col['clave']] = $col['ejemplo'];
        }

        return $this->normalizarFila($tipo, $cruda);
    }

    /** @param array<string, mixed> $normalizada */
    public function esFilaEjemplo(TipoImportacion $tipo, array $normalizada): bool
    {
        return $normalizada === $this->filaEjemploNormalizada($tipo);
    }

    public function descargarPlantilla(TipoImportacion $tipo, string $formato = 'xlsx'): StreamedResponse
    {
        return $this->escritor->descargarPlantilla($tipo, $this->columnas($tipo), $formato);
    }

    public function descargarErrores(Importacion $importacion): StreamedResponse
    {
        return $this->escritor->descargarErrores($importacion, $this->cabeceras($importacion->tipo));
    }

    /**
     * @param  array<int, mixed>  $cabecerasCrudas
     * @return array{mapa: array<int, string>, faltantes: list<string>, desconocidas: list<string>}
     */
    public function mapearCabeceras(TipoImportacion $tipo, array $cabecerasCrudas): array
    {
        return $this->normalizador->mapearCabeceras($this->columnas($tipo), $cabecerasCrudas);
    }

    /**
     * @param  array<string, mixed>  $cruda
     * @return array<string, mixed>
     */
    public function normalizarFila(TipoImportacion $tipo, array $cruda): array
    {
        return $this->normalizador->normalizarFila($tipo, $cruda);
    }

    /**
     * @param  array<string, mixed>  $datos
     * @return array<string, list<string>>
     */
    public function validarFila(TipoImportacion $tipo, array $datos, bool $representanteExiste = false): array
    {
        return $this->normalizador->validarFila($tipo, $datos, $representanteExiste);
    }
}
