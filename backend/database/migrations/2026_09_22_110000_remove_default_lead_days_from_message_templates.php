<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Setelan "tanggal default H+" dibatalkan: jadwal interview di HBM fleksibel,
     * jadi tanggal selalu dipilih manual per pelamar. Kolom ini tidak pernah
     * menyimpan nilai selain default-nya, jadi tidak ada data yang hilang.
     */
    public function up(): void
    {
        Schema::table('message_templates', function (Blueprint $table) {
            if (Schema::hasColumn('message_templates', 'default_lead_days')) {
                $table->dropColumn('default_lead_days');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('message_templates', function (Blueprint $table) {
            if (!Schema::hasColumn('message_templates', 'default_lead_days')) {
                $table->unsignedTinyInteger('default_lead_days')->default(3)->after('default_time');
            }
        });
    }
};
