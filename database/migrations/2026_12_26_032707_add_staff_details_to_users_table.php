<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('phone', 20)->nullable();
            $table->enum('job_title', ['kepala_outlet', 'barista'])->default('barista');
            $table->time('shift_start')->nullable();
            $table->time('shift_end')->nullable();
            $table->enum('duty_status', ['on_shift', 'off_duty', 'on_leave'])->default('off_duty');
        });
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn(
            ['phone', 'job_title', 'shift_start', 'shift_end', 'duty_status']
        ));
    }
};