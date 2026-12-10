<?php

return [
    'timezone' => 'Asia/Jakarta',
    'day_two_hours' => 24,
    'day_three_hours' => 48,
    'expanded_after_hours' => 72,
    'departure_escalation' => true,
    'twice_from_days' => 5,
    'frequent_from_days' => 3,
    'repeat_hours' => 3,
    'cashier_repeat_hours' => 3,
    'cooldown_hours' => 3,
    'early' => ['open' => '08:00', 'second' => '16:00', 'close' => '17:00', 'weekdays' => [1, 2, 3, 4, 5], 'holidays' => []],
    'expanded' => ['open' => '07:00', 'second' => '17:00', 'close' => '21:00', 'weekdays' => [1, 2, 3, 4, 5, 6, 7], 'holidays' => []],
    'approval_target_days' => 2,
    'cashier_target_days' => 1,
    'cashier_cutoff' => '16:00',
    'email_enabled' => env('ST_MAIL_ENABLED', false),
    'staff_email' => ['approval' => true, 'execution' => true, 'reminder' => true, 'submission' => false],
    'pdf_python' => env('ST_PDF_PYTHON', PHP_OS_FAMILY === 'Windows' ? 'python' : 'python3'),
];
