<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureApiUserContext
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $client = $request->attributes->get('tenantClient');
        $roles = $user?->getRoleNames()->values()->all() ?? [];
        $role = count($roles) === 1 ? $roles[0] : null;
        $expectedPurpose = match ($role) {
            'developer' => 'developer_api',
            'admin', 'viewer' => 'frontend_bff',
            default => null,
        };
        $expectedAbility = $role === 'developer' ? 'developer-api' : 'frontend-bff';
        $token = $user?->currentAccessToken();
        $tokenAbilities = $token?->abilities;

        if (
            ! $user
            || ! $user->is_active
            || ! $client
            || $expectedPurpose === null
            || $client->purpose !== $expectedPurpose
            || ! is_array($tokenAbilities)
            || ! in_array($expectedAbility, $tokenAbilities, true)
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Konteks API client atau pengguna tidak diizinkan.',
            ], 403);
        }

        return $next($request);
    }
}
