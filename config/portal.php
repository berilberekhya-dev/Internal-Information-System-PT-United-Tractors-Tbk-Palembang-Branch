<?php

return ['demo' => env('PORTAL_DEMO_MODE', false), 'timezone' => 'Asia/Jakarta',
    'backup_status_path' => env('PORTAL_BACKUP_STATUS_PATH', storage_path('app/private/operations/backup-status.json')),
    'minimum_free_bytes' => 268435456,
];
