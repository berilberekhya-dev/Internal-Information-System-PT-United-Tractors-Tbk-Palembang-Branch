<?php

namespace App\Support;

use App\Models\Vehicle;

final class InspectionCatalog
{
    public const ITEMS = [
        'tyres' => 'Ban, velg & baut roda', 'engine_oil' => 'Oli mesin', 'radiator' => 'Air radiator', 'extinguisher' => 'APAR',
        'seatbelt' => 'Sabuk pengaman', 'mirrors' => 'Spion', 'horn' => 'Klakson & alarm mundur', 'panel' => 'Panel kontrol',
        'brakes' => 'Sistem rem', 'steering' => 'Sistem kemudi', 'lights' => 'Lampu-lampu', 'battery' => 'Baterai',
        'ac' => 'AC', 'wipers' => 'Wiper', 'belt' => 'V-belt', 'glass' => 'Kaca depan, samping & belakang',
        'buggy_whip' => 'Buggy whip', 'radio' => 'Radio komunikasi', 'four_wd' => 'Sistem 4WD',
    ];

    public const QUICK = ['body' => 'Bodi kendaraan', 'panel' => 'Panel / indikator', 'documents' => 'Surat kendaraan'];

    public const OPTIONAL = ['buggy_whip', 'radio', 'four_wd'];

    public const CONSENT = [
        'version' => 'p2h-v1', 'unit' => 'Saya menyatakan dengan sebenar-benarnya bahwa kesimpulan kondisi unit sesuai pemeriksaan saya.',
        'fitness' => 'Saya menyatakan dengan sebenar-benarnya bahwa kondisi kebugaran saya sesuai isian.',
        'risk' => 'Saya bersedia menanggung risiko kerusakan dan kehilangan sesuai SOP yang berlaku.',
    ];

    public static function consent(string $locale = 'id'): array
    {
        $locale = $locale === 'en' ? 'en' : 'id';

        return ['version' => 'p2h-v2', 'locale' => $locale,
            'unit' => UiText::translate(self::CONSENT['unit'], $locale),
            'fitness' => UiText::translate(self::CONSENT['fitness'], $locale),
            'risk' => UiText::translate(self::CONSENT['risk'], $locale)];
    }

    public static function day(): string
    {
        return now()->timezone('Asia/Jakarta')->toDateString();
    }

    public static function kind(Vehicle $v): string
    {
        return $v->condition === 'normal' && $v->valid_p2h_on?->format('Y-m-d') === self::day() ? 'quick' : 'full';
    }

    public static function fields(string $kind, Vehicle $v): array
    {
        $result = [];
        foreach ($kind === 'quick' ? self::QUICK : self::ITEMS as $key => $label) {
            $result[] = ['key' => $key, 'label' => $label, 'optional' => in_array($key, self::OPTIONAL, true) && ! in_array($key, $v->optional_equipment ?? [], true)];
        }

        return $result;
    }
}
