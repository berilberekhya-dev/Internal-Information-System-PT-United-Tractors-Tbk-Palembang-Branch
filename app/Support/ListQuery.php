<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class ListQuery
{
    public static function term(?string $text): string
    {
        return '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], trim($text ?? '')).'%';
    }

    public static function search(Builder $q, Request $r, array $columns, array $relations = []): void
    {
        $r->validate(['page' => 'nullable|integer|min:1', 'assets_page' => 'nullable|integer|min:1', 'claims_page' => 'nullable|integer|min:1']);
        if (! $r->filled('q')) {
            return;
        }
        $term = self::term($r->input('q'));
        $q->where(function ($sub) use ($term, $columns, $relations) {
            foreach ($columns as $column) {
                $sub->orWhere($column, 'ilike', $term);
            }
            foreach ($relations as $relation => $fields) {
                $sub->orWhereHas($relation, function ($related) use ($fields, $term) {
                    $related->where(function ($row) use ($fields, $term) {
                        foreach ($fields as $field) {
                            $row->orWhere($field, 'ilike', $term);
                        }
                    });
                });
            }
        });
    }
}
