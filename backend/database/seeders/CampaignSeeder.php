<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use App\Models\Campaign;

class CampaignSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $campaigns = [
            [
                'title' => 'Full Stack Developer',
                'department' => 'IT',
                'token' => 'IT-2026-FSD',
                'status' => 'active',
                'priority' => 3, // high
                'description' => 'Mencari programmer handal untuk mengembangkan sistem ERP dan HR internal perusahaan.',
                'launched_at' => now()->subDays(10),
                'closed_at' => now()->addDays(50),
            ],
            [
                'title' => 'Document Control Staff',
                'department' => 'Document Control',
                'token' => 'DC-2026-STF',
                'status' => 'active',
                'priority' => 2, // medium
                'description' => 'Staff Document Control ISO 22000 dan ISO 9001 untuk sertifikasi produk organik.',
                'launched_at' => now()->subDays(5),
                'closed_at' => now()->addDays(20),
            ],
            [
                'title' => 'Digital Marketing Specialist',
                'department' => 'Marketing',
                'token' => 'MKT-2026-DMS',
                'status' => 'active',
                'priority' => 1, // low
                'description' => 'Spesialis pemasaran digital untuk produk ekspor gula kelapa B2B.',
                'launched_at' => now()->subDays(15),
                'closed_at' => now()->addDays(15),
            ],
            [
                'title' => 'Export-Import (Exim) Officer',
                'department' => 'Exim',
                'token' => 'EXIM-2026-OFC',
                'status' => 'active',
                'priority' => 3, // high
                'description' => 'Menangani administrasi ekspor, perizinan, sertifikat asal barang, dan logistik internasional.',
                'launched_at' => now()->subDays(2),
                'closed_at' => now()->addDays(25),
            ],
            [
                'title' => 'Operator Mesin Kristalisasi',
                'department' => 'Produksi',
                'token' => 'PROD-2026-OM',
                'status' => 'active',
                'priority' => 3, // high
                'description' => 'Mengoperasikan dan memantau mesin kristalisasi gula kelapa pada shift produksi.',
                'launched_at' => now()->subDays(30),
                'closed_at' => now()->addDays(10),
            ],
            [
                'title' => 'Supervisor PPIC',
                'department' => 'PPIC',
                'token' => 'PPIC-2026-SPV',
                'status' => 'active',
                'priority' => 2, // medium
                'description' => 'Membuat Production Plan dan memonitor Inventory gudang bahan baku serta barang jadi.',
                'launched_at' => now()->subDays(8),
                'closed_at' => now()->addDays(40),
            ],
            [
                'title' => 'Purchasing Staff Ekspedisi',
                'department' => 'Purchasing',
                'token' => 'PURC-2026-STF',
                'status' => 'active',
                'priority' => 2, // medium
                'description' => 'Bertanggung jawab dalam negosiasi vendor ekspedisi dan bahan penolong.',
                'launched_at' => now()->subDays(12),
                'closed_at' => now()->addDays(20),
            ],
            [
                'title' => 'Accounting & Tax Staff',
                'department' => 'Finance',
                'token' => 'FIN-2026-ACT',
                'status' => 'active',
                'priority' => 3, // high
                'description' => 'Menangani pembukuan harian, pembuatan laporan keuangan, dan kepatuhan pajak (SPT/PPN).',
                'launched_at' => now()->subDays(3),
                'closed_at' => now()->addDays(30),
            ],
            [
                'title' => 'QA Internal Auditor',
                'department' => 'QA',
                'token' => 'QA-2026-AUD',
                'status' => 'active',
                'priority' => 3, // high
                'description' => 'Melakukan internal audit terhadap sistem manajemen mutu (ISO, HACCP, Organik).',
                'launched_at' => now()->subDays(20),
                'closed_at' => now()->addDays(10),
            ],
            [
                'title' => 'QC Inspector Pabrik',
                'department' => 'QC',
                'token' => 'QC-2026-INS',
                'status' => 'active',
                'priority' => 2, // medium
                'description' => 'Melakukan inspeksi proses dari penerimaan nira dasar hingga produk barang jadi.',
                'launched_at' => now()->subDays(1),
                'closed_at' => now()->addDays(45),
            ],
            [
                'title' => 'Penyuluh Internal Control System (ICS) ICS-Organik',
                'department' => 'Organic',
                'token' => 'ORG-2026-ICS',
                'status' => 'active',
                'priority' => 3, // high
                'description' => 'Melakukan visitasi dan penyuluhan kepada kelompok tani kelapa untuk kepatuhan SOP Organik (EU, NOP, JAS).',
                'launched_at' => now()->subDays(25),
                'closed_at' => now()->addDays(30),
            ],
            [
                'title' => 'Kepala Gudang Ekspor',
                'department' => 'Warehouse',
                'token' => 'WH-2026-KPG',
                'status' => 'closed',
                'priority' => 1, // low
                'description' => 'Bertanggung jawab memimpin jalannya manajemen bongkar muat produk jadi untuk proses stuffing ke kontainer export.',
                'launched_at' => now()->subDays(40),
                'closed_at' => now()->subDays(2),
            ],
            [
                'title' => 'Teknisi Maintenance Mesin',
                'department' => 'Engineering',
                'token' => 'ENG-2026-TEK',
                'status' => 'paused',
                'priority' => 2, // medium
                'description' => 'Mencegah kerusakan dan maintenance harian pada seluruh alat konveyor dan mekanik produksi.',
                'launched_at' => null,
                'closed_at' => null,
            ],
        ];

        foreach ($campaigns as $camp) {
            Campaign::create($camp);
        }
    }
}
