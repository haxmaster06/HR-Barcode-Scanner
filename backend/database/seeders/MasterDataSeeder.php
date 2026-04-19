<?php

namespace Database\Seeders;

use App\Models\EducationLevel;
use App\Models\JobTitle;
use App\Models\Position;
use Illuminate\Database\Seeder;

class MasterDataSeeder extends Seeder
{
    public function run(): void
    {
        // ===== Education Levels =====
        $educations = [
            ['name' => 'SD', 'level' => 1],
            ['name' => 'SMP', 'level' => 2],
            ['name' => 'SMA/SMK', 'level' => 3],
            ['name' => 'D1', 'level' => 4],
            ['name' => 'D2', 'level' => 5],
            ['name' => 'D3', 'level' => 6],
            ['name' => 'D4/S1', 'level' => 7],
            ['name' => 'S2', 'level' => 8],
            ['name' => 'S3', 'level' => 9],
        ];

        foreach ($educations as $edu) {
            EducationLevel::firstOrCreate(['name' => $edu['name']], $edu);
        }

        // ===== Job Titles =====
        $jobTitles = [
            ['name' => 'Staff', 'description' => 'Karyawan level pelaksana'],
            ['name' => 'Senior Staff', 'description' => 'Karyawan senior berpengalaman'],
            ['name' => 'Supervisor', 'description' => 'Pengawas tim operasional'],
            ['name' => 'Kepala Bagian', 'description' => 'Kepala bagian / section head'],
            ['name' => 'Asisten Manager', 'description' => 'Asisten manajer departemen'],
            ['name' => 'Manager', 'description' => 'Manajer departemen'],
            ['name' => 'Senior Manager', 'description' => 'Manajer senior lintas departemen'],
            ['name' => 'General Manager', 'description' => 'General manager divisi'],
            ['name' => 'Director', 'description' => 'Direktur perusahaan'],
        ];

        foreach ($jobTitles as $jt) {
            JobTitle::firstOrCreate(['name' => $jt['name']], $jt);
        }

        // ===== Positions =====
        $positions = [
            ['name' => 'Operator Produksi', 'department' => 'Production'],
            ['name' => 'QC Inspector', 'department' => 'QC'],
            ['name' => 'QA Internal Auditor', 'department' => 'QA'],
            ['name' => 'Staff Administrasi', 'department' => 'Admin'],
            ['name' => 'Staff HRD', 'department' => 'HRD'],
            ['name' => 'Staff Purchasing', 'department' => 'Purchasing'],
            ['name' => 'Staff PPIC', 'department' => 'PPIC'],
            ['name' => 'Staff Finance', 'department' => 'Finance'],
            ['name' => 'Staff Accounting', 'department' => 'Finance'],
            ['name' => 'Staff Marketing', 'department' => 'Marketing'],
            ['name' => 'Staff IT', 'department' => 'IT'],
            ['name' => 'Kepala Gudang', 'department' => 'Warehouse'],
            ['name' => 'Driver / Ekspedisi', 'department' => 'Logistics'],
            ['name' => 'Maintenance Technician', 'department' => 'Engineering'],
            ['name' => 'Supervisor Produksi', 'department' => 'Production'],
        ];

        foreach ($positions as $pos) {
            Position::firstOrCreate(['name' => $pos['name']], $pos);
        }
    }
}
