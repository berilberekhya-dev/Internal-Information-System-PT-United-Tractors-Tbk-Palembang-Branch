<?php

namespace App\Support;

final class Organization
{
    public const ROLES = [
        'BM' => ['Branch Manager', null], 'ADH' => ['Administration Department Head', 'ADM'],
        'SECRETARY' => ['Secretary', 'ADM'], 'CASHIER' => ['Cashier', 'ADM'], 'GA_OFFICER' => ['General Affairs Officer', 'ADM'],
        'GA_MAINTENANCE' => ['General Affairs Maintenance', 'ADM'], 'IT_OFFICER' => ['IT Officer', 'ADM'],
        'AR_OFFICER' => ['Account Receivable Officer', 'ADM'], 'SECURITY' => ['Security', 'ADM'],
        'PDH' => ['Part Department Head', 'Sparepart'], 'PTO' => ['Part Transaction Officer', 'Sparepart'],
        'COP' => ['Customer Order Processor', 'Sparepart'], 'WAREHOUSE' => ['Warehouse', 'Sparepart'],
        'ASC' => ['After Sales Consultant', 'Sparepart'], 'PSC' => ['Parts Supply Chain', 'Sparepart'], 'PART_ADMIN' => ['Administration Part', 'Sparepart'],
        'SDH' => ['Service Department Head', 'Service'], 'SERVICE_ADMIN' => ['Administration Service', 'Service'],
        'BOO' => ['Branch Operation Officer', 'Service'], 'SCHEDULER' => ['Scheduler', 'Service'],
        'SUPERVISOR' => ['Supervisor', 'Service'], 'MECHANIC' => ['Mechanic', 'Service'], 'FACILITY_OFFICER' => ['Facility Officer', 'Service'],
    ];

    public const CAPABILITIES = ['manage_users', 'manage_vehicles', 'manage_assets', 'manage_information', 'view_security', 'manage_letters'];

    public const SYSTEM_ROLES = ['SUPERADMIN' => ['Superadmin', null], 'DEVELOPER' => ['Developer', null]];

    public static function roles(): array
    {
        return self::ROLES + self::SYSTEM_ROLES;
    }

    public const DEPARTMENTS = ['ADM', 'Sparepart', 'Service'];
}
