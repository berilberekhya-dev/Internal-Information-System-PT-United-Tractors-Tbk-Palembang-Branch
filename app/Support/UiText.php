<?php

namespace App\Support;

final class UiText
{
    public static function translate(string $text, ?string $locale = null): string
    {
        if (($locale ?? app()->getLocale()) !== 'en') {
            return $text;
        }
        static $messages;
        $messages ??= json_decode(file_get_contents(resource_path('js/lib/messages.json')), true, 512, JSON_THROW_ON_ERROR);

        return $messages[$text] ?? $text;
    }
}
