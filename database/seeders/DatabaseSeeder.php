<?php

namespace Database\Seeders;

use App\Models\Outlet;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $outlet = Outlet::updateOrCreate(
            ['code' => 'OTL-001'],
            ['name' => 'Outlet Keliling 1', 'route_description' => 'Area Alun-Alun']
        );

        User::updateOrCreate(
            ['email' => 'admin@kopijago.test'],
            ['name' => 'Admin', 'password' => 'password', 'role' => 'admin']
        );

        User::updateOrCreate(
            ['email' => 'petugas@kopijago.test'],
            ['name' => 'Petugas 1', 'password' => 'password', 'role' => 'petugas', 'outlet_id' => $outlet->id]
        );
    }
}