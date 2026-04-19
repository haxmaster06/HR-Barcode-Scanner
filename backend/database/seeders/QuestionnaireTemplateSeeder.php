<?php

namespace Database\Seeders;

use App\Models\QuestionnaireTemplate;
use Illuminate\Database\Seeder;

class QuestionnaireTemplateSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // ==============================================
        // TEMPLATE 1: Operator Produksi (Pabrik)
        // ==============================================
        $t1 = QuestionnaireTemplate::create([
            'name' => 'Template Evaluasi Operator Produksi',
            'description' => 'Kuesioner standar untuk menyeleksi kandidat operator produksi, mencakup pemahaman K3, kesiapan kerja shift, dan pengalaman teknis dasar.',
            'is_default' => true,
        ]);

        $t1_q1 = $t1->items()->create([
            'step' => 1, 'question' => 'Apakah Anda bersedia bekerja dengan sistem shift (Pagi/Sore/Malam)?', 'type' => 'multiple_choice',
            'options' => ['Ya, bersedia', 'Tidak bersedia'], 'sort_order' => 1,
            'scoring_rules' => ['Ya, bersedia' => 10, 'Tidak bersedia' => 0]
        ]);
        
        $t1_q2 = $t1->items()->create([
            'step' => 1, 'question' => 'Apakah Anda memiliki masalah kesehatan tertentu yang menghalangi pekerjaan fisik berat?', 'type' => 'multiple_choice',
            'options' => ['Ya', 'Tidak'], 'sort_order' => 2,
            'scoring_rules' => ['Tidak' => 10, 'Ya' => -5]
        ]);

        // Branching Q3 if health issues = Ya
        $t1->items()->create([
            'parent_item_id' => $t1_q2->id,
            'step' => 1, 'question' => 'Sebutkan jenis masalah kesehatan fisik tersebut:', 'type' => 'text',
            'sort_order' => 3, 'scoring_rules' => [],
            'logic_rules' => ['action' => 'show', 'condition' => 'equals', 'value' => 'Ya']
        ]);

        $t1->items()->create([
            'step' => 1, 'question' => 'Apa tindakan pertama yang Anda lakukan jika menemukan tumpahan bahan cair yang licin di area mesin pabrik?', 'type' => 'multiple_choice',
            'options' => ['Langsung membersihkannya sendiri', 'Melapor ke supervisor', 'Menandai area dan memanggil tim kebersihan', 'Membiarkannya jika bukan area saya'], 'sort_order' => 4,
            'scoring_rules' => ['Menandai area dan memanggil tim kebersihan' => 10, 'Melapor ke supervisor' => 5], 'weight' => 2
        ]);

        $t1->items()->create([
            'step' => 1, 'question' => 'Singkatan SOP dalam pekerjaan merujuk pada:', 'type' => 'multiple_choice',
            'options' => ['Standard Operator Procedure', 'System Operating Process', 'Standard Operating Procedure', 'Security Operator Pattern'], 'sort_order' => 5,
            'scoring_rules' => ['Standard Operating Procedure' => 5]
        ]);

        $t1_q6 = $t1->items()->create([
            'step' => 1, 'question' => 'Apakah Anda memiliki pengalaman mengoperasikan alat berat (misal: Forklift)?', 'type' => 'multiple_choice',
            'options' => ['Ya', 'Tidak'], 'sort_order' => 6,
            'scoring_rules' => ['Ya' => 10]
        ]);

        // Branching Q7 if uses heavy equipment
        $t1->items()->create([
            'parent_item_id' => $t1_q6->id,
            'step' => 1, 'question' => 'Apakah Anda memiliki SIO (Surat Izin Operator) yang masih berlaku?', 'type' => 'multiple_choice',
            'options' => ['Ya, masih aktif', 'Pernah punya, tapi sudah mati', 'Tidak punya'], 'sort_order' => 7,
            'scoring_rules' => ['Ya, masih aktif' => 15, 'Pernah punya, tapi sudah mati' => 5],
            'logic_rules' => ['action' => 'show', 'condition' => 'equals', 'value' => 'Ya']
        ]);

        $t1->items()->create([
            'step' => 1, 'question' => 'Bagaimana sikap Anda jika target produksi shift hari ini belum tercapai namun jam kerja Anda telah usai?', 'type' => 'textarea',
            'sort_order' => 8, 'scoring_rules' => []
        ]);


        // ==============================================
        // TEMPLATE 2: Staff Quality Control / Assurance
        // ==============================================
        $t2 = QuestionnaireTemplate::create([
            'name' => 'Asesmen Staf Quality Control (QC)',
            'description' => 'Evaluasi kandidat bagian mutu. Mengetahui keahlian analisis, ketelitian, dan integritas kandidat QC.'
        ]);

        $t2->items()->create([
            'step' => 1, 'question' => 'Apa prinsip utama kontrol kualitas (QC) dalam industri makanan?', 'type' => 'multiple_choice',
            'options' => ['Mempercepat produksi', 'Mengurangi biaya bahan', 'Menjamin produk aman dan sesuai standar', 'Mengawasi kinerja operasional pekerja'], 'sort_order' => 1,
            'scoring_rules' => ['Menjamin produk aman dan sesuai standar' => 10]
        ]);

        $t2_q2 = $t2->items()->create([
            'step' => 1, 'question' => 'Apakah Anda pernah menjumpai cacat produk pada lini produksi sebelumnya?', 'type' => 'multiple_choice',
            'options' => ['Pernah', 'Belum Pernah'], 'sort_order' => 2,
            'scoring_rules' => ['Pernah' => 5]
        ]);

        // Branching Q3 if answered Pernah
        $t2->items()->create([
            'parent_item_id' => $t2_q2->id,
            'step' => 1, 'question' => 'Jelaskan bagaimana Anda menangani cacat produk tersebut agar tidak lolos ke proses selanjutnya.', 'type' => 'textarea',
            'sort_order' => 3, 'scoring_rules' => [],
            'logic_rules' => ['action' => 'show', 'condition' => 'equals', 'value' => 'Pernah']
        ]);

        $t2->items()->create([
            'step' => 1, 'question' => 'Singkatan dari HACCP adalah:', 'type' => 'multiple_choice',
            'options' => ['Hazard Analysis and Critical Control Point', 'Health Assessment and Care Condition Plan', 'High Analysis Criteria Control Policy', 'Tidak tahu'], 'sort_order' => 4,
            'scoring_rules' => ['Hazard Analysis and Critical Control Point' => 15]
        ]);

        $t2->items()->create([
            'step' => 1, 'question' => 'Berapa batas toleransi pH ideal untuk pengecekan produk basa kuat (Standard: 8.5 s/d 9.5)? Jika hasil ukur 9.6, apa tindakan Anda?', 'type' => 'textarea',
            'sort_order' => 5, 'scoring_rules' => []
        ]);

        $t2_q6 = $t2->items()->create([
            'step' => 1, 'question' => 'Apakah Anda memiliki sertifikasi terkait Halal Auditing atau ISO 22000?', 'type' => 'multiple_choice',
            'options' => ['Ya', 'Tidak'], 'sort_order' => 6,
            'scoring_rules' => ['Ya' => 10]
        ]);

        // Branching Q7 
        $t2->items()->create([
            'parent_item_id' => $t2_q6->id,
            'step' => 1, 'question' => 'Sebutkan lembaga penerbit sertifikasi tersebut beserta tahun masa berlakunya:', 'type' => 'text',
            'sort_order' => 7, 'scoring_rules' => [],
            'logic_rules' => ['action' => 'show', 'condition' => 'equals', 'value' => 'Ya']
        ]);

        $t2->items()->create([
            'step' => 1, 'question' => 'Anda diperintahkan atasan untuk meloloskan barang cacat demi target pengiriman. Apa respon Anda?', 'type' => 'textarea',
            'sort_order' => 8, 'scoring_rules' => []
        ]);


        // ==============================================
        // TEMPLATE 3: Digital Marketing & Sales
        // ==============================================
        $t3 = QuestionnaireTemplate::create([
            'name' => 'Kemampuan Digital Marketing Spesialis',
            'description' => 'Satu set pertanyaan untuk menguji wawasan kandidat terhadap metrik pemasaran digital, periklanan, dan analisis kampanye.'
        ]);

        $t3->items()->create([
            'step' => 1, 'question' => 'Pilih platform iklan digital yang menurut Anda paling efektif untuk B2B', 'type' => 'multiple_choice',
            'options' => ['TikTok Ads', 'Facebook Ads', 'LinkedIn Ads', 'Pinterest Ads'], 'sort_order' => 1,
            'scoring_rules' => ['LinkedIn Ads' => 10, 'Facebook Ads' => 5]
        ]);

        $t3_q2 = $t3->items()->create([
            'step' => 1, 'question' => 'Apakah Anda familiar dengan Google Analytics 4 (GA4)?', 'type' => 'multiple_choice',
            'options' => ['Sangat Familiar', 'Tahu Konsep Dasarnya', 'Tidak Familiar'], 'sort_order' => 2,
            'scoring_rules' => ['Sangat Familiar' => 10, 'Tahu Konsep Dasarnya' => 5]
        ]);

        // Branching
        $t3->items()->create([
            'parent_item_id' => $t3_q2->id,
            'step' => 1, 'question' => 'Jelaskan perbedaan paling fundamental antara Universal Analytics dan GA4!', 'type' => 'textarea',
            'sort_order' => 3, 'scoring_rules' => [],
            'logic_rules' => ['action' => 'show', 'condition' => 'equals', 'value' => 'Sangat Familiar']
        ]);

        $t3->items()->create([
            'step' => 1, 'question' => 'Arti dari CTR adalah...', 'type' => 'multiple_choice',
            'options' => ['Cost to Rating', 'Click Through Rate', 'Conversion Traffic Ratio', 'Customer Tracking Route'], 'sort_order' => 4,
            'scoring_rules' => ['Click Through Rate' => 10]
        ]);

        $t3->items()->create([
            'step' => 1, 'question' => 'Apa strategi CTA (Call to Action) terbaik jika barang yang dijual berharga tinggi (High Ticket)?', 'type' => 'multiple_choice',
            'options' => ['"Beli Sekarang"', '"Tambahkan ke Keranjang"', '"Chat Sales via WhatsApp"', '"Jadwalkan Konsultasi Gratis"'], 'sort_order' => 5,
            'scoring_rules' => ['"Jadwalkan Konsultasi Gratis"' => 10, '"Chat Sales via WhatsApp"' => 8]
        ]);

        $t3_q6 = $t3->items()->create([
            'step' => 1, 'question' => 'Pernah mengoperasikan Email Marketing software?', 'type' => 'multiple_choice',
            'options' => ['Pernah', 'Belum'], 'sort_order' => 6,
            'scoring_rules' => ['Pernah' => 10]
        ]);

        // Branching
        $t3->items()->create([
            'parent_item_id' => $t3_q6->id,
            'step' => 1, 'question' => 'Sebutkan software Email Marketing yang rutin Anda gunakan (mis: Mailchimp, KirimEmail, dsb) dan taktik subject line terbaik Anda:', 'type' => 'textarea',
            'sort_order' => 7, 'scoring_rules' => [],
            'logic_rules' => ['action' => 'show', 'condition' => 'equals', 'value' => 'Pernah']
        ]);

        $t3->items()->create([
            'step' => 1, 'question' => 'Berikan satu contoh promosi hook untuk produk "Gula Kelapa Organik".', 'type' => 'textarea',
            'sort_order' => 8, 'scoring_rules' => []
        ]);


        // ==============================================
        // TEMPLATE 4: Financial Staff / Accounting
        // ==============================================
        $t4 = QuestionnaireTemplate::create([
            'name' => 'Tes Administrasi Keuangan & Pajak',
            'description' => 'Paket pertanyaan untuk seleksi staf Finance / Accounting, mencakup pengetahuan pembukuan dasar perpajakan dan PPh.'
        ]);

        $t4->items()->create([
            'step' => 1, 'question' => 'Laporan yang menunjukkan posisi harta, utang, dan modal pada suatu tanggal disebut:', 'type' => 'multiple_choice',
            'options' => ['Laporan Laba Rugi', 'Laporan Arus Kas', 'Neraca (Balance Sheet)', 'Laporan Perubahan Modal'], 'sort_order' => 1,
            'scoring_rules' => ['Neraca (Balance Sheet)' => 15]
        ]);

        $t4->items()->create([
            'step' => 1, 'question' => 'Berapa tarif dasar PPN (Pajak Pertambahan Nilai) yang mulai berlaku per tahun 2025 di Indonesia secara umum?', 'type' => 'multiple_choice',
            'options' => ['10%', '11%', '12%', '15%'], 'sort_order' => 2,
            'scoring_rules' => ['12%' => 10, '11%' => 5]
        ]);

        $t4_q3 = $t4->items()->create([
            'step' => 1, 'question' => 'Apakah Anda memiliki Brevet Pajak?', 'type' => 'multiple_choice',
            'options' => ['Brevet A & B', 'Brevet C', 'Sedang dalam masa pendidikan Brevet', 'Tidak Memiliki'], 'sort_order' => 3,
            'scoring_rules' => ['Brevet A & B' => 15, 'Brevet C' => 20, 'Sedang dalam masa pendidikan Brevet' => 8]
        ]);

        // Branching
        $t4->items()->create([
            'parent_item_id' => $t4_q3->id,
            'step' => 1, 'question' => 'Dimana Anda mengambil pelatihan Brevet tersebut dan tahun berapa lulus ujiannya?', 'type' => 'text',
            'sort_order' => 4, 'scoring_rules' => [],
            'logic_rules' => ['action' => 'show', 'condition' => 'contains', 'value' => 'Brevet']
        ]);

        $t4_q5 = $t4->items()->create([
            'step' => 1, 'question' => 'Software akuntansi apa (ERP) yang sudah Anda kuasai?', 'type' => 'checkboxes',
            'options' => ['Accurate', 'Zahir', 'Jurnal / Mekari', 'SAP', 'Odoo ERP', 'Lainnya'], 'sort_order' => 5,
            'scoring_rules' => ['Accurate' => 5, 'SAP' => 10, 'Odoo ERP' => 8]
        ]);

        // Branching
        $t4->items()->create([
            'parent_item_id' => $t4_q5->id,
            'step' => 1, 'question' => 'Mohon tuliskan nama software akuntansi lainnya yang Anda gunakan:', 'type' => 'text',
            'sort_order' => 6, 'scoring_rules' => [],
            'logic_rules' => ['action' => 'show', 'condition' => 'contains', 'value' => 'Lainnya']
        ]);

        $t4->items()->create([
            'step' => 1, 'question' => 'Jelaskan perbedaan antara biaya (cost) dan beban (expense).', 'type' => 'textarea',
            'sort_order' => 7, 'scoring_rules' => []
        ]);

        $t4->items()->create([
            'step' => 1, 'question' => 'Jika Anda menemukan perbedaan signifikan pada rekonsiliasi bank akhir bulan, apa langkah pertama Anda?', 'type' => 'textarea',
            'sort_order' => 8, 'scoring_rules' => []
        ]);


        // ==============================================
        // TEMPLATE 5: Tech / Programmer / IT
        // ==============================================
        $t5 = QuestionnaireTemplate::create([
            'name' => 'Technical Interview IT Developer',
            'description' => 'Paket screening untuk posisi web programmer dan full stack engineer. Mengecek pemahaman clean code, framework, dan arsitektur database.'
        ]);

        $t5->items()->create([
            'step' => 1, 'question' => 'Manakah di bawah ini yang merupakan keuntungan utama arsitektur REST API?', 'type' => 'multiple_choice',
            'options' => ['Hanya bisa membaca JSON', 'Stateless dan memiliki cacheable infrastructure', 'Memerlukan koneksi WebSocket terus menerus', 'Terhubung langsung ke UI form submit'], 'sort_order' => 1,
            'scoring_rules' => ['Stateless dan memiliki cacheable infrastructure' => 15]
        ]);

        $t5_q2 = $t5->items()->create([
            'step' => 1, 'question' => 'Apakah Anda memiliki pengalaman bekerja dengan framework React / Next.js?', 'type' => 'multiple_choice',
            'options' => ['Ya, Advanced (Bisa membuat custom hook dll)', 'Ya, Basic (Hanya menggunakan komponen dasar)', 'Tidak'], 'sort_order' => 2,
            'scoring_rules' => ['Ya, Advanced (Bisa membuat custom hook dll)' => 15, 'Ya, Basic (Hanya menggunakan komponen dasar)' => 8]
        ]);

        // Branching
        $t5->items()->create([
            'parent_item_id' => $t5_q2->id,
            'step' => 1, 'question' => 'Di Next.js, kapankah kita membutuhkan instruksi \'use client\' di awal file?', 'type' => 'textarea',
            'sort_order' => 3, 'scoring_rules' => [],
            'logic_rules' => ['action' => 'show', 'condition' => 'contains', 'value' => 'Ya']
        ]);

        $t5->items()->create([
            'step' => 1, 'question' => 'Dalam Laravel, apa fungsi dari fitur Eloquent ORM?', 'type' => 'multiple_choice',
            'options' => ['Untuk merotate public IP', 'Design Template Engine (seperti Blade)', 'Mapping Model Data PHP dengan Relasi Tabel Database secara Object-Oriented', 'Untuk load-balancing route'], 'sort_order' => 4,
            'scoring_rules' => ['Mapping Model Data PHP dengan Relasi Tabel Database secara Object-Oriented' => 10]
        ]);

        $t5_q5 = $t5->items()->create([
            'step' => 1, 'question' => 'Pernah melakukan deployment aplikasi menggunakan CI/CD Pipeline (misal: GitHub Actions, GitLab CI, Jenkins)?', 'type' => 'multiple_choice',
            'options' => ['Sering, saya merancang YAML pipelinenya', 'Pernah, tapi sekadar menggunakan/push kode saja', 'Belum pernah sama sekali'], 'sort_order' => 5,
            'scoring_rules' => ['Sering, saya merancang YAML pipelinenya' => 15, 'Pernah, tapi sekadar menggunakan/push kode saja' => 5]
        ]);

        // Branching
        $t5->items()->create([
            'parent_item_id' => $t5_q5->id,
            'step' => 1, 'question' => 'Jelaskan tahapan CI/CD yang biasa Anda buat (contoh: Linting -> Test -> Build -> Deploy):', 'type' => 'textarea',
            'sort_order' => 6, 'scoring_rules' => [],
            'logic_rules' => ['action' => 'show', 'condition' => 'equals', 'value' => 'Sering, saya merancang YAML pipelinenya']
        ]);

        $t5->items()->create([
            'step' => 1, 'question' => 'Berapa rata-rata skor Lighthouse untuk performa web yang biasa Anda capai pada aplikasi production?', 'type' => 'multiple_choice',
            'options' => ['> 90', '70 - 89', '50 - 69', '< 50', 'Saya tidak pernah mengecek'], 'sort_order' => 7,
            'scoring_rules' => ['> 90' => 10, '70 - 89' => 5, 'Saya tidak pernah mengecek' => -5]
        ]);

        $t5->items()->create([
            'step' => 1, 'question' => 'Sebutkan repositori public GitHub Anda / Lampirkan link (URL):', 'type' => 'text',
            'sort_order' => 8, 'scoring_rules' => []
        ]);


        // ==============================================
        // TEMPLATE 6: General HR / Soft Skills
        // ==============================================
        $t6 = QuestionnaireTemplate::create([
            'name' => 'Cakupan Soft Skill & Leadership Umum',
            'description' => 'Gunakan ini sebagai tambahan kampanye untuk calon staf generalis atau penyelia (supervisor).'
        ]);

        $t6->items()->create([
            'step' => 1, 'question' => 'Ketika menghadapi konflik pendapat antara Anda dan atasan, apa sikap pertama Anda?', 'type' => 'multiple_choice',
            'options' => ['Menuruti saja untuk menghindari masalah', 'Berdiam diri', 'Mempertahankan argumen mati-matian di depan rapat', 'Mendiskusikannya empat mata dengan data dan kerendahan hati'], 'sort_order' => 1,
            'scoring_rules' => ['Mendiskusikannya empat mata dengan data dan kerendahan hati' => 15]
        ]);

        $t6_q2 = $t6->items()->create([
            'step' => 1, 'question' => 'Pernahkah Anda memimpin tim atau regu tugas (walaupun sementara)?', 'type' => 'multiple_choice',
            'options' => ['Ya', 'Belum'], 'sort_order' => 2,
            'scoring_rules' => ['Ya' => 10]
        ]);

        // Branching a
        $t6->items()->create([
            'parent_item_id' => $t6_q2->id,
            'step' => 1, 'question' => 'Berapa banyak anggota yang ada dalam tim Anda saat itu?', 'type' => 'text',
            'sort_order' => 3, 'scoring_rules' => [],
            'logic_rules' => ['action' => 'show', 'condition' => 'equals', 'value' => 'Ya']
        ]);

        // Branching b
        $t6->items()->create([
            'parent_item_id' => $t6_q2->id,
            'step' => 1, 'question' => 'Menurut Anda, apa hal tersulit dalam memimpin teman / rekan sebaya?', 'type' => 'textarea',
            'sort_order' => 4, 'scoring_rules' => [],
            'logic_rules' => ['action' => 'show', 'condition' => 'equals', 'value' => 'Ya']
        ]);

        $t6->items()->create([
            'step' => 1, 'question' => 'Anda diperintahkan mengerjakan dua pekerjaan deadline hari ini dari dua divisi yang berbeda. Anda akan:', 'type' => 'multiple_choice',
            'options' => ['Mengerjakan yang mudah dulu', 'Mengomunikasikan prioritas urgensi kepada kedua manajer', 'Mengerjakan acak', 'Sengaja pulang lebih awal'], 'sort_order' => 5,
            'scoring_rules' => ['Mengomunikasikan prioritas urgensi kepada kedua manajer' => 15]
        ]);

        $t6_q6 = $t6->items()->create([
            'step' => 1, 'question' => 'Apakah Anda rutin mengambil kursus/online class untuk pengembangan diri setahun terakhir?', 'type' => 'multiple_choice',
            'options' => ['Ya', 'Tidak'], 'sort_order' => 6,
            'scoring_rules' => ['Ya' => 10]
        ]);

        // Branching
        $t6->items()->create([
            'parent_item_id' => $t6_q6->id,
            'step' => 1, 'question' => 'Sebutkan 1 hal baru relevan yang baru Anda pelajari akhir-akhir ini:', 'type' => 'text',
            'sort_order' => 7, 'scoring_rules' => [],
            'logic_rules' => ['action' => 'show', 'condition' => 'equals', 'value' => 'Ya']
        ]);

        $t6->items()->create([
            'step' => 1, 'question' => 'Jelaskan tujuan akhir / cita-cita Anda bersama perusahaan.', 'type' => 'textarea',
            'sort_order' => 8, 'scoring_rules' => []
        ]);
    }
}
