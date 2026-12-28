<?php

namespace App\Http\Controllers\Cuenta;

use App\Http\Controllers\Controller;
use App\Http\Requests\Cuenta\UpsertToursRequest;
use App\Models\UserTour;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TourController extends Controller
{
    private const MAX_TOURS_PER_USER = 300;

    public function upsert(UpsertToursRequest $request): JsonResponse
    {
        $user = $request->user();

        $deduplicados = [];
        foreach ($request->validated('tours') as $item) {
            $key = (string) $item['key'];
            $deduplicados[$key] = [
                'user_id' => $user->id,
                'tour_key' => $key,
                'version' => (int) $item['version'],
                'status' => (string) $item['status'],
            ];
        }

        DB::transaction(function () use ($user, $deduplicados) {
            $claves = array_keys($deduplicados);
            $existentes = $user->tours()->pluck('tour_key')->all();
            $nuevas = array_diff($claves, $existentes);

            if ((count($existentes) + count($nuevas)) > self::MAX_TOURS_PER_USER) {
                throw ValidationException::withMessages([
                    'tours' => [__('comunicacion.tours_limite_excedido', ['max' => self::MAX_TOURS_PER_USER])],
                ]);
            }

            $ahora = now();
            $filas = array_map(fn (array $fila) => [
                ...$fila,
                'created_at' => $ahora,
                'updated_at' => $ahora,
            ], array_values($deduplicados));

            UserTour::query()->upsert($filas, ['user_id', 'tour_key'], ['version', 'status', 'updated_at']);
        });

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.tours_guardados'),
            'tours' => $user->toursPayload(),
        ]);
    }

    public function destroy(Request $request): JsonResponse
    {
        $request->user()->tours()->delete();

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.tours_reiniciados'),
            'tours' => (object) [],
        ]);
    }
}
