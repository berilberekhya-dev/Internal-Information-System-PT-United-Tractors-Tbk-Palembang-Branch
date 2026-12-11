<?php

namespace App\Models\Concerns;

use App\Services\WorkReference;

/**
 * Gives a work record its short display reference (TK-2612-0318) when it is created, inside the creating transaction, so a
 * rolled back submission never burns a number. The model names its type; the month comes from its creation time in WIB.
 */
trait HasWorkReference
{
    abstract public function workKind(): string;

    public static function bootHasWorkReference(): void
    {
        static::created(function ($model) {
            WorkReference::issue($model->workKind(), (int) $model->getKey(), $model->created_at ?? $model->submitted_at ?? now());
        });
    }
}
