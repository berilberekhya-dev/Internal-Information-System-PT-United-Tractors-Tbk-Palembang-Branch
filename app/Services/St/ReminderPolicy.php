<?php

namespace App\Services\St;

use Carbon\CarbonImmutable as Clock;

class ReminderPolicy
{
    public function days(string $departure, Clock $at): int
    {
        $local = $at->setTimezone(config('st.timezone'))->startOfDay();

        return (int) $local->diffInDays(Clock::parse($departure, $local->timezone)->startOfDay(), false);
    }

    public function tier(Clock $submitted, string $departure, Clock $at): int
    {
        $hours = ($at->timestamp - $submitted->timestamp) / 3600;
        $age = $hours >= config('st.day_three_hours') ? 3 : ($hours >= config('st.day_two_hours') ? 2 : 1);
        $days = $this->days($departure, $at);
        $proximity = $days <= config('st.frequent_from_days') ? 3 : ($days <= config('st.twice_from_days') ? 2 : 1);

        return config('st.departure_escalation') ? max($age, $proximity) : $age;
    }

    public function window(Clock $submitted, Clock $at): array
    {
        return config($at->gte($submitted->addHours(config('st.expanded_after_hours'))) ? 'st.expanded' : 'st.early');
    }

    public function open(Clock $submitted, Clock $at): bool
    {
        $local = $at->setTimezone(config('st.timezone'));
        $w = $this->window($submitted, $at);

        return in_array($local->isoWeekday(), $w['weekdays'], true)
            && ! in_array($local->toDateString(), $w['holidays'], true)
            && $local->betweenIncluded($local->setTimeFromTimeString($w['open']), $local->setTimeFromTimeString($w['close']));
    }

    /** Earliest eligible instant. Re-evaluate at thresholds even during a closed weekend. */
    public function next(Clock $submitted, string $departure, Clock $from, ?Clock $last, int $todayCount, bool $cashier = false): Clock
    {
        $local = $from->setTimezone(config('st.timezone'));
        $startDate = $local->toDateString();
        for ($iteration = 0; $iteration < 2000; $iteration++) {
            $w = $this->window($submitted, $local);
            $tier = $cashier ? 3 : $this->tier($submitted, $departure, $local);
            $open = $local->setTimeFromTimeString($w['open']);
            $second = $local->setTimeFromTimeString($w['second']);
            $count = $local->toDateString() === $startDate ? $todayCount : 0;
            $interval = max(config('st.cooldown_hours'), $tier === 3 ? config($cashier ? 'st.cashier_repeat_hours' : 'st.repeat_hours') : 0);
            $ready = $last?->addHours($interval);
            $slot = $open->isSameMinute($local) || ($tier === 2 && $second->isSameMinute($local));
            if ($this->open($submitted, $local) && (! $last || ((! $ready || $local->gte($ready)) && ($tier === 3 || ($count < $tier && $slot))))) {
                return $local->utc();
            }
            $next = $local->addDay()->startOfDay();
            $candidates = [$open, $second, $ready];
            foreach (['day_two_hours', 'day_three_hours', 'expanded_after_hours'] as $key) {
                $candidates[] = $submitted->addHours(config('st.'.$key));
            }
            foreach ($candidates as $candidate) {
                if ($candidate && $candidate->gt($local) && $candidate->lt($next)) {
                    $next = $candidate->setTimezone($local->timezone);
                }
            }
            $local = $next;
        }
        throw new \LogicException('Kalender ST tidak memiliki waktu pengiriman yang tersedia.');
    }
}
