<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // outlet_id kosong berarti pengeluaran kantor pusat.
    public function up(): void
    {
        Schema::table('expenses', fn (Blueprint $table) => $table->unsignedBigInteger('outlet_id')->nullable()->change());
    }

    public function down(): void
    {
        Schema::table('expenses', fn (Blueprint $table) => $table->unsignedBigInteger('outlet_id')->nullable(false)->change());
    }
};