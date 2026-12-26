<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('outlets', function (Blueprint $table) {
            $table->enum('status', ['active', 'maintenance', 'inactive'])->default('active');
            $table->string('zone', 50)->nullable();
            $table->string('cart_unit_id', 30)->nullable();
            $table->time('shift_start')->nullable();
            $table->time('shift_end')->nullable();
        });

        DB::table('outlets')->where('active', false)->update(['status' => 'inactive']);

        Schema::table('outlets', fn (Blueprint $table) => $table->dropColumn('active'));
    }

    public function down(): void
    {
        Schema::table('outlets', fn (Blueprint $table) => $table->boolean('active')->default(true));

        DB::table('outlets')->where('status', 'inactive')->update(['active' => false]);

        Schema::table('outlets', fn (Blueprint $table) => $table->dropColumn(
            ['status', 'zone', 'cart_unit_id', 'shift_start', 'shift_end']
        ));
    }
};