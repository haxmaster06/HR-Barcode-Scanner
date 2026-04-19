<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('applicants', function (Blueprint $table) {
            // Biodata pribadi
            $table->text('address')->nullable()->after('phone');
            $table->string('birth_place')->nullable()->after('address');
            $table->date('birth_date')->nullable()->after('birth_place');
            
            // Pendidikan detail
            $table->string('graduation_major')->nullable()->after('education');
            
            // Foto (wajib)
            $table->string('photo_ktp')->nullable()->after('skills');
            $table->string('photo_self')->nullable()->after('photo_ktp');
            
            // Dokumen (opsional)
            $table->string('document_cv')->nullable()->after('photo_self');
            $table->string('document_ijazah')->nullable()->after('document_cv');
            $table->string('document_sertifikat')->nullable()->after('document_ijazah');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('applicants', function (Blueprint $table) {
            $table->dropColumn([
                'address', 
                'birth_place', 
                'birth_date', 
                'graduation_major', 
                'photo_ktp', 
                'photo_self', 
                'document_cv', 
                'document_ijazah', 
                'document_sertifikat'
            ]);
        });
    }
};
