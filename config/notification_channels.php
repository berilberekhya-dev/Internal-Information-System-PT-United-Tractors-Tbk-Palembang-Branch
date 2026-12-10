<?php

return [
    'email_enabled' => env('PORTAL_EMAIL_ENABLED', false),
    'email_enabled_after' => env('PORTAL_EMAIL_ENABLED_AFTER'),
    'employee_id' => env('PORTAL_EMAIL_EMPLOYEE_ID', 'it_officer.demo'),
    'recipient' => 'duhrii@unitedtractors.com',
    'sender' => 'pupalembang2023@gmail.com',
    'portal_url' => env('PORTAL_EMAIL_URL', env('APP_URL', 'http://127.0.0.1:8000')),
];
