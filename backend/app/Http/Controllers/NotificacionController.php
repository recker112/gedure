<?php

namespace App\Http\Controllers;

use App\Http\Resources\NotificacionResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Feed personal de notificaciones persistentes paginado por cursor
 * (`cursorPaginate()` ordenado por `created_at DESC, id DESC`).
 */
class NotificacionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'solo_no_leidas' => ['sometimes', 'boolean'],
            'per_page' => ['sometimes', 'integer', 'min:5', 'max:50'],
            'cursor' => ['sometimes', 'nullable', 'string'],
        ]);

        $user = $request->user();
        $soloNoLeidas = filter_var($validated['solo_no_leidas'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $perPage = (int) ($validated['per_page'] ?? 15);

        $page = $user->notifications()
            ->when($soloNoLeidas, fn ($q) => $q->whereNull('read_at'))
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->cursorPaginate($perPage);

        return response()->json([
            'status' => 200,
            'data' => NotificacionResource::collection($page->items())->resolve(),
            'meta' => [
                'next_cursor' => $page->nextCursor()?->encode(),
                'prev_cursor' => $page->previousCursor()?->encode(),
                'per_page' => $page->perPage(),
                'has_more' => $page->hasMorePages(),
                'unread_count' => $user->unreadNotifications()->count(),
            ],
        ]);
    }

    public function noLeidas(Request $request): JsonResponse
    {
        return response()->json([
            'status' => 200,
            'data' => [
                'unread_count' => $request->user()->unreadNotifications()->count(),
            ],
        ]);
    }

    public function leer(Request $request, string $notificacion): JsonResponse
    {
        $user = $request->user();
        $item = $user->notifications()->whereKey($notificacion)->first();

        if ($item === null) {
            return response()->json([
                'status' => 404,
                'msg' => __('notificaciones.no_encontrada'),
            ], 404);
        }

        if ($item->read_at === null) {
            $item->markAsRead();
            $item->refresh();
        }

        return response()->json([
            'status' => 200,
            'msg' => __('notificaciones.marcada_leida'),
            'data' => NotificacionResource::make($item)->resolve(),
            'meta' => [
                'unread_count' => $user->unreadNotifications()->count(),
            ],
        ]);
    }

    public function leerTodas(Request $request): JsonResponse
    {
        $marcadas = $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return response()->json([
            'status' => 200,
            'msg' => __('notificaciones.todas_leidas'),
            'data' => [
                'marcadas' => $marcadas,
                'unread_count' => 0,
            ],
        ]);
    }
}
