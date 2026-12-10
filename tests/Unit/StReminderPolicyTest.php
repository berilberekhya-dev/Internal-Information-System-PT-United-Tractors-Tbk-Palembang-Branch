<?php

namespace Tests\Unit;

use App\Services\St\ReminderPolicy;
use Carbon\CarbonImmutable as Clock;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class StReminderPolicyTest extends TestCase
{
    private function at(string $time): Clock
    {
        return Clock::parse($time, 'Asia/Jakarta')->utc();
    }

    public static function tiers(): array
    {
        return [[0, 7, 1], [23, 6, 1], [24, 6, 2], [47, 7, 2], [48, 7, 3], [72, 9, 3], [0, 5, 2], [0, 4, 2], [0, 3, 3], [0, 2, 3], [0, 1, 3], [0, 0, 3], [0, -1, 3]];
    }

    #[DataProvider('tiers')]
    public function test_faster_dimension_wins(int $age, int $days, int $tier): void
    {
        $now = $this->at('2026-11-25 01:00');
        $departure = $now->setTimezone('Asia/Jakarta')->addDays($days)->toDateString();
        $this->assertSame($tier, app(ReminderPolicy::class)->tier($now->subHours($age), $departure, $now));
    }

    public static function gates(): array
    {
        return [
            ['2026-11-25 07:59:59', 48, false], ['2026-11-25 08:00:00', 48, true], ['2026-11-25 17:00:00', 48, true],
            ['2026-11-25 17:00:01', 48, false], ['2026-11-25 20:00:00', 71, false], ['2026-11-25 20:00:00', 72, true],
            ['2026-11-28 08:00:00', 24, false], ['2026-11-28 07:00:00', 72, true], ['2026-11-28 21:00:00', 72, true],
            ['2026-11-28 21:00:01', 72, false], ['2026-11-28 06:59:59', 72, false],
        ];
    }

    #[DataProvider('gates')]
    public function test_window_boundaries(string $local, int $age, bool $expected): void
    {
        $at = $this->at($local);
        $this->assertSame($expected, app(ReminderPolicy::class)->open($at->subHours($age), $at));
    }

    public function test_slots_cooldown_closed_days_thresholds_and_coalescing(): void
    {
        $p = app(ReminderPolicy::class);
        $start = $this->at('2026-11-23 08:00');
        $next = fn ($at, $last, $count, $departure = '2026-11-30', $cashier = false) => $p->next($start, $departure, $this->at($at), $last ? $this->at($last) : null, $count, $cashier)->setTimezone('Asia/Jakarta')->format('d H:i');
        $this->assertSame('24 08:00', $next('2026-11-23 08:00', '2026-11-23 08:00', 1));
        $this->assertSame('24 16:00', $next('2026-11-24 08:00', '2026-11-24 08:00', 1));
        $this->assertSame('25 08:00', $next('2026-11-24 16:01', '2026-11-24 13:30', 1));
        $this->assertSame('25 11:00', $next('2026-11-25 08:00', '2026-11-25 08:00', 1));
        $this->assertSame('26 08:00', $next('2026-11-25 17:01', '2026-11-25 14:00', 3));
        $this->assertSame('27 07:00', $next('2026-11-26 21:30', '2026-11-26 19:00', 4));
        $this->assertSame('23 11:00', $next('2026-11-23 08:00', '2026-11-23 08:00', 1, '2026-11-25'));
        $this->assertSame('23 11:00', $next('2026-11-23 08:00', '2026-11-23 08:00', 1, '2026-12-25', true));
        $this->assertSame('27 13:23', $next('2026-11-27 13:23', '2026-11-25 14:00', 0));
        config(['st.early.holidays' => ['2026-11-24']]);
        $this->assertSame('25 08:00', $next('2026-11-24 11:00', null, 0));
        $this->assertSame(0, $p->days('2026-11-25', Clock::parse('2026-11-24T17:00:00Z')));
        $this->assertSame(1, $p->days('2026-11-25', Clock::parse('2026-11-24T16:59:59Z')));
    }
}
