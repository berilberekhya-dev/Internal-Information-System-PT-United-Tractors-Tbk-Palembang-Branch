<?php

$messages = require base_path('vendor/laravel/framework/src/Illuminate/Translation/lang/en/validation.php');
$messages['attributes'] = [
    'employee_id' => 'employee ID', 'current_password' => 'current password',
    'theme' => 'appearance', 'locale' => 'language', 'purpose' => 'purpose of use',
    'photos' => 'photos', 'photos.*' => 'photo', 'resolution' => 'work results',
    'asset_number' => 'asset number', 'serial_number' => 'serial number',
    'inspection_metadata.odometer' => 'inspection odometer',
    'inspection_metadata.last_service_odometer' => 'last service odometer',
    'team_id' => 'team', 'pic_id' => 'person in charge',
    'starts_on' => 'start date', 'ends_on' => 'end date',
];

return $messages;
