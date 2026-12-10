<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UserFactory extends Factory
{
    protected static ?string $password;

    public function definition(): array
    {
        return ['name' => fake()->name(), 'email' => fake()->unique()->safeEmail(), 'email_verified_at' => now(), 'employee_id' => fake()->unique()->numerify('TEST-#######'), 'role_code' => 'MECHANIC', 'department' => 'Service', 'location' => 'Palembang', 'active' => true, 'must_change_password' => false, 'capabilities' => [], 'password' => static::$password ??= Hash::make('Test-only-password!'), 'remember_token' => Str::random(10)];
    }
}
