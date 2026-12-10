<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PreferenceController extends Controller
{
    public function update(Request $request)
    {
        $data = $request->validate([
            'theme' => ['required', Rule::in(['light', 'dark', 'system'])],
            'locale' => ['required', Rule::in(['id', 'en'])],
            'font_size' => ['sometimes', 'required', Rule::in(['small', 'medium', 'large'])],
        ]);
        if ($user = $request->user()) {
            $user->update($data);
        }

        // An older client omitting font_size must retain the current preference.
        $data['font_size'] ??= $request->attributes->get('portal_preferences')['font_size'] ?? 'medium';

        return response()->json($data)
            ->cookie('portal_theme', $data['theme'], 525600, '/', null, $request->isSecure(), true, false, 'lax')
            ->cookie('portal_font_size', $data['font_size'], 525600, '/', null, $request->isSecure(), true, false, 'lax')
            ->cookie('portal_locale', $data['locale'], 525600, '/', null, $request->isSecure(), true, false, 'lax');
    }
}
