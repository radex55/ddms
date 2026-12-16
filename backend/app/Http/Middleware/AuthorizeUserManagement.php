<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthorizeUserManagement
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $client = $request->attributes->get('tenantClient');
        $abilities = $user?->currentAccessToken()?->abilities;

        abort_unless(
            $client?->purpose === 'frontend_bff'
                && is_array($abilities)
                && in_array('frontend-bff', $abilities, true)
                && $user?->hasRole('admin')
                && $user->can('users.manage'),
            403
        );

        return $next($request);
    }
}
