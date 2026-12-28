<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\DestroyWebpushRequest;
use App\Http\Requests\Auth\StoreWebpushRequest;
use App\Models\Auth\PushSubscription;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class WebpushController extends Controller
{
    /**
     * Registra o actualiza la suscripción Web Push del navegador y la liga al
     * token Sanctum de la sesión actual. Si se supera `MAX_PER_USER`, poda las
     * suscripciones más antiguas del usuario.
     */
    public function subscribe(StoreWebpushRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        DB::transaction(function () use ($request, $user) {
            /** @var PushSubscription $subscription */
            $subscription = $user->updatePushSubscription(
                $request->input('endpoint'),
                $request->input('keys.p256dh'),
                $request->input('keys.auth'),
                $request->input('contentEncoding'),
            );

            $subscription->personal_access_token_id = $user->currentAccessToken()?->getKey();
            $subscription->save();

            $this->pruneOldest($user, $subscription);
        });

        return response()->json([
            'status' => 200,
            'msg' => 'Suscrito al servicio de notificaciones push.',
        ]);
    }

    /**
     * Elimina la suscripción coincidente perteneciente al usuario autenticado.
     */
    public function unsubscribe(DestroyWebpushRequest $request): JsonResponse
    {
        $request->user()->deletePushSubscription($request->input('endpoint'));

        return response()->json([
            'status' => 200,
            'msg' => 'Suscripción push eliminada.',
        ]);
    }

    private function pruneOldest(User $user, PushSubscription $current): void
    {
        $sobrantes = $user->pushSubscriptions()
            ->whereKeyNot($current->getKey())
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->pluck('id')
            ->slice(PushSubscription::MAX_PER_USER - 1);

        if ($sobrantes->isNotEmpty()) {
            PushSubscription::query()->whereKey($sobrantes->all())->delete();
        }
    }
}
