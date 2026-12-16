<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthorizeEquipmentAccess
{
    public function handle(Request $request, Closure $next, string $action): Response
    {
        $user = $request->user();
        $client = $request->attributes->get('tenantClient');
        $tokenAbilities = $user?->currentAccessToken()?->abilities;

        if ($client?->purpose === 'developer_api') {
            $allowed = $user?->hasRole('developer')
                && is_array($tokenAbilities)
                && in_array('developer-api', $tokenAbilities, true)
                && $user->can('api.equipments.manage');
        } else {
            $permission = 'equipments.'.$action;
            $allowed = $client?->purpose === 'frontend_bff'
                && $user?->hasAnyRole(['admin', 'viewer'])
                && $user->can($permission)
                && ($action === 'view' || $user->hasRole('admin'));
        }

        abort_unless($allowed, 403);

        return $next($request);
    }
}
