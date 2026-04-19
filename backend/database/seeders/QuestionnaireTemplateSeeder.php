<?php

namespace Database\Seeders;

use App\Models\QuestionnaireTemplate;
use App\Models\QuestionnaireTemplateItem;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Schema;

class QuestionnaireTemplateSeeder extends Seeder
{
    /**
     * Questionnaire Template Seeder - FINAL PROFESSIONAL VERSION (NO LOOPS)
     * Every single question is unique and industry-specific.
     * Context: Organic Coconut Sugar Industry
     */
    public function run(): void
    {
        Schema::disableForeignKeyConstraints();
        QuestionnaireTemplateItem::query()->delete();
        QuestionnaireTemplate::query()->delete();
        Schema::enableForeignKeyConstraints();

        $this->seedIT();
        $this->seedDocControl();
        $this->seedMarketing();
        $this->seedFinance();
        $this->seedProduction();
        $this->seedPurchasing();
        $this->seedQA();
        $this->seedQC();
        $this->seedExim();
        $this->seedHR();
        $this->seedIntegrityLogic();
    }

    private function seedIT() {
        $t = QuestionnaireTemplate::create(['name' => 'IT - Traceability & Digital Logistics', 'description' => 'Sistem Barcode, QR Traceability, & ERP Produksi Gula Kelapa.']);
        
        $q1 = $t->items()->create(['step' => 1, 'question' => 'Bagaimana Anda merancang arsitektur database untuk pelacakan (traceability) batch gula dari 2.000+ petani berbeda?', 'type' => 'textarea', 'sort_order' => 1]);
        $q2 = $t->items()->create(['step' => 1, 'question' => 'Pernah mengintegrasikan sistem Laravel dengan printer label barcode Zebra atau Honeywell?', 'type' => 'multiple_choice', 'options' => ['Ya, Pernah', 'Tidak'], 'scoring_rules' => ['Ya, Pernah' => 5, 'Tidak' => 0], 'sort_order' => 2]);
        $t->items()->create(['parent_item_id' => $q2->id, 'step' => 1, 'question' => 'Bahasa perintah printer apa yang Anda gunakan (ZPL/EPL/DPL)?', 'type' => 'text', 'sort_order' => 3, 'logic_rules' => ['trigger_value' => 'Ya, Pernah']]);
        
        $t->items()->create(['step' => 1, 'question' => 'Apa solusi teknis Anda jika server di pabrik (luar pulau) mengalami gangguan koneksi ke cloud selama 48 jam?', 'type' => 'textarea', 'sort_order' => 4]);
        $q5 = $t->items()->create(['step' => 1, 'question' => 'Pernah membangun sistem penimbangan otomatis yang datanya langsung masuk ke ERP?', 'type' => 'multiple_choice', 'options' => ['Ya', 'Belum'], 'scoring_rules' => ['Ya' => 5, 'Belum' => 0], 'sort_order' => 5]);
        $t->items()->create(['parent_item_id' => $q5->id, 'step' => 1, 'question' => 'Protokol komunikasi apa yang Anda gunakan (RS232/USB/TCP-IP)?', 'type' => 'text', 'sort_order' => 6, 'logic_rules' => ['trigger_value' => 'Ya']]);
        
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara Anda memitigasi serangan SQL Injection pada dashboard admin yang mengelola data sertifikat organik?', 'type' => 'textarea', 'sort_order' => 7]);
        $t->items()->create(['step' => 1, 'question' => 'Optimasi apa yang Anda lakukan pada React jika dashboard real-time monitoring sering mengalami lag?', 'type' => 'textarea', 'sort_order' => 8]);
        $t->items()->create(['step' => 1, 'question' => 'Sebutkan tool state management favorit Anda dan alasan pemilihannya (Zustand/Redux/Context API)!', 'type' => 'text', 'sort_order' => 9]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana manajemen backup data Anda untuk menghindari kehilangan data audit trail selama 5 tahun?', 'type' => 'textarea', 'sort_order' => 10]);
        $t->items()->create(['step' => 1, 'question' => 'Apa kebijakan Anda dalam merawat hardware (Laptop/PC) di area pabrik yang berdebu gula sangat pekat?', 'type' => 'textarea', 'sort_order' => 11]);
        $t->items()->create(['step' => 1, 'question' => 'Mampu bekerja dengan tim jarak jauh menggunakan tools Git/Agile (Jira/Trello)?', 'type' => 'multiple_choice', 'options' => ['Sangat Mampu', 'Kurang Terbiasa'], 'scoring_rules' => ['Sangat Mampu' => 5, 'Kurang Terbiasa' => 1], 'sort_order' => 12]);
        $t->items()->create(['step' => 1, 'question' => 'Jelaskan pengalaman Anda dalam melakukan enkripsi pada REST API!', 'type' => 'textarea', 'sort_order' => 13]);
        $t->items()->create(['step' => 1, 'question' => 'Pernah mengurus migrasi server antar penyedia (misal: AWS ke Google Cloud)?', 'type' => 'multiple_choice', 'options' => ['Pernah', 'Belum'], 'scoring_rules' => ['Pernah' => 5, 'Belum' => 0], 'sort_order' => 14]);
        $t->items()->create(['step' => 1, 'question' => 'Sebutkan 3 library React favorit Anda untuk visualisasi data (Chart/Graph)!', 'type' => 'text', 'sort_order' => 15]);
    }

    private function seedDocControl() {
        $t = QuestionnaireTemplate::create(['name' => 'Document Control - Sertifikasi Organik', 'description' => 'Manajemen dokumen kuesioner audit & standar organik nasional/internasional.']);
        
        $t->items()->create(['step' => 1, 'question' => 'Apa saja dokumen krusial yang harus disiapkan 1 bulan sebelum Audit Eksternal USDA Organic?', 'type' => 'textarea', 'sort_order' => 1]);
        $q2 = $t->items()->create(['step' => 1, 'question' => 'Pernah mengelola daftar Farmers List (ICS) lebih dari 1.000 petani?', 'type' => 'multiple_choice', 'options' => ['Ya', 'Tidak'], 'scoring_rules' => ['Ya' => 5, 'Tidak' => 0], 'sort_order' => 2]);
        $t->items()->create(['parent_item_id' => $q2->id, 'step' => 1, 'question' => 'Bagaimana cara Anda memverifikasi keaslian dokumen Sertifikat Lahan Petani?', 'type' => 'textarea', 'sort_order' => 3, 'logic_rules' => ['trigger_value' => 'Ya']]);
        
        $t->items()->create(['step' => 1, 'question' => 'Jelaskan prosedur penomoran dokumen (Coding) untuk SOP Produksi Gula Kristal vs Gula Cair!', 'type' => 'text', 'sort_order' => 4]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana Anda memastikan staf lapangan tidak menggunakan formulir logbook versi lama (Obsolete)?', 'type' => 'textarea', 'sort_order' => 5]);
        $t->items()->create(['step' => 1, 'question' => 'Apa peran Document Control saat terjadi temuan ketidaksesuaian (NC) dari Auditor?', 'type' => 'textarea', 'sort_order' => 6]);
        $t->items()->create(['step' => 1, 'question' => 'Berapa tahun masa retensi (penyimpanan) dokumen Logbook Pemasakan Gula sesuai standar BRC?', 'type' => 'text', 'sort_order' => 7]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana teknik Anda melakukan digitalisasi dokumen fisik agar memiliki resolusi tinggi namun ukuran file kecil?', 'type' => 'textarea', 'sort_order' => 8]);
        $t->items()->create(['step' => 1, 'question' => 'Sebutkan 3 elemen wajib yang harus ada dalam Master List of Internal Documents!', 'type' => 'text', 'sort_order' => 9]);
        $t->items()->create(['step' => 1, 'question' => 'Mahir menggunakan Google Workspace atau SharePoint untuk kolaborasi dokumen?', 'type' => 'multiple_choice', 'options' => ['Sangat Mahir', 'Cukup', 'Belum Pernah'], 'scoring_rules' => ['Sangat Mahir' => 5, 'Cukup' => 3, 'Belum Pernah' => 0], 'sort_order' => 10]);
        $t->items()->create(['step' => 1, 'question' => 'Apa itu formulir ICS-04 dan mengapa sangat krusial dalam audit organik?', 'type' => 'textarea', 'sort_order' => 11]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana Anda mencegah kebocoran data rahasia buyer (Buyer Specification) ke pihak luar?', 'type' => 'textarea', 'sort_order' => 12]);
        $t->items()->create(['step' => 1, 'question' => 'Pernah menerbitkan Change Request Form untuk perubahan alur produksi?', 'type' => 'multiple_choice', 'options' => ['Pernah', 'Belum'], 'sort_order' => 13]);
        $t->items()->create(['step' => 1, 'question' => 'Apa tindakan Anda jika dokumen "Bukti Pembelian Nira" hilang sebagian akibat bencana alam?', 'type' => 'textarea', 'sort_order' => 14]);
        $t->items()->create(['step' => 1, 'question' => 'Sanggup menyelesaikan tumpukan arsip dokumen dalam tenggat waktu 1 minggu pra-audit?', 'type' => 'multiple_choice', 'options' => ['Ya, Siap', 'Mungkin'], 'scoring_rules' => ['Ya, Siap' => 5, 'Mungkin' => 2], 'sort_order' => 15]);
    }

    private function seedMarketing() {
        $t = QuestionnaireTemplate::create(['name' => 'Marketing - Global Organic Market', 'description' => 'Strategi pemasaran gula kelapa premium ke pasar ekspor.']);
        
        $t->items()->create(['step' => 1, 'question' => 'Jelaskan perbedaan USP (Unique Selling Point) Gula Kelapa Jawa dibanding Gula Kelapa Filipina untuk pasar Eropa!', 'type' => 'textarea', 'sort_order' => 1]);
        $q2 = $t->items()->create(['step' => 1, 'question' => 'Pernah menjalankan campaign B2B marketing di platform LinkedIn atau Alibaba?', 'type' => 'multiple_choice', 'options' => ['Pernah', 'Belum'], 'scoring_rules' => ['Pernah' => 5, 'Belum' => 0], 'sort_order' => 2]);
        $t->items()->create(['parent_item_id' => $q2->id, 'step' => 1, 'question' => 'Berapa rata-rata Conversion Rate atau ROAS yang pernah Anda capai?', 'type' => 'text', 'sort_order' => 3, 'logic_rules' => ['trigger_value' => 'Pernah']]);
        
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana strategi Branding Anda untuk meyakinkan konsumen bahwa produk Gula HBM benar-benar 100% Organik?', 'type' => 'textarea', 'sort_order' => 4]);
        $t->items()->create(['step' => 1, 'question' => 'Sebutkan 3 trend gaya hidup sehat di Amerika Serikat yang bisa kita manfaatkan sebagai angle promosi!', 'type' => 'textarea', 'sort_order' => 5]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara Anda merespon permintaan Buyer besar yang meminta diskon 25% dengan syarat kontrak 2 tahun?', 'type' => 'textarea', 'sort_order' => 6]);
        $t->items()->create(['step' => 1, 'question' => 'Apa peran visual konten (Video/Foto) dalam menaikkan nilai jual produk agribisnis menurut Anda?', 'type' => 'textarea', 'sort_order' => 7]);
        $t->items()->create(['step' => 1, 'question' => 'Paham konsep SEO internasional untuk menarik buyer dari luar negeri?', 'type' => 'multiple_choice', 'options' => ['Ya', 'Tidak'], 'sort_order' => 8]);
        $t->items()->create(['step' => 1, 'question' => 'Sebutkan 3 pameran dagang pangan internasional (Exhibition) yang paling relevan bagi produk kita!', 'type' => 'text', 'sort_order' => 9]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana strategi Anda dalam mengumpulkan data kompetitor (Competitor Intelligence) secara etis?', 'type' => 'textarea', 'sort_order' => 10]);
        $t->items()->create(['step' => 1, 'question' => 'Mampu menyusun Business Proposal ekspor dalam Bahasa Inggris secara mandiri?', 'type' => 'multiple_choice', 'options' => ['Ya', 'Tidak'], 'sort_order' => 11]);
        $t->items()->create(['step' => 1, 'question' => 'Buatlah naskah email penawaran (Cold Email) singkat untuk calon Buyer di Jerman!', 'type' => 'textarea', 'sort_order' => 12]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara Anda berkolaborasi dengan tim Produksi jika ada permintaan kustomisasi kemasan dari Buyer?', 'type' => 'textarea', 'sort_order' => 13]);
        $t->items()->create(['step' => 1, 'question' => 'Apa tool riset pasar favorit Anda (Ahrefs/SEMRush/Google Trends)?', 'type' => 'text', 'sort_order' => 14]);
        $t->items()->create(['step' => 1, 'question' => 'Siap bekerja dengan target omzet bulanan yang ambisius?', 'type' => 'multiple_choice', 'options' => ['Sangat Siap', 'Ragu-ragu'], 'sort_order' => 15]);
    }

    private function seedFinance() {
        $t = QuestionnaireTemplate::create(['name' => 'Finance - Agribisnis & Ekspor', 'description' => 'Audit, budget, pajak ekspor, & rekonsiliasi nira.']);
        
        $t->items()->create(['step' => 1, 'question' => 'Jelaskan alur kontrol biaya logistik mulai dari desa penderes hingga ke pelabuhan muat!', 'type' => 'textarea', 'sort_order' => 1]);
        $q2 = $t->items()->create(['step' => 1, 'question' => 'Pernah mengelola Cash Flow untuk pembelian komoditas harian (Tengkulak/Pengepul)?', 'type' => 'multiple_choice', 'options' => ['Sering', 'Belum'], 'scoring_rules' => ['Sering' => 5, 'Belum' => 0], 'sort_order' => 2]);
        $t->items()->create(['parent_item_id' => $q2->id, 'step' => 1, 'question' => 'Bagaimana Anda mencegah kebocoran uang tunai (Fraud) di level lapangan?', 'type' => 'textarea', 'sort_order' => 3, 'logic_rules' => ['trigger_value' => 'Sering']]);
        
        $t->items()->create(['step' => 1, 'question' => 'Paham mengenai prosedur Pengenaan PPh Pasal 22 untuk ekspor komoditas tertentu?', 'type' => 'multiple_choice', 'options' => ['Ya', 'Tidak'], 'scoring_rules' => ['Ya' => 5, 'Tidak' => 0], 'sort_order' => 4]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana teknik Anda melakukan rekonsiliasi antara Data Timbangan Nira vs Stock Opname Gula Semut?', 'type' => 'textarea', 'sort_order' => 5]);
        $t->items()->create(['step' => 1, 'question' => 'Jelaskan cara Anda menghitung penyusutan (Depreciation) aset mesin Vacuum Evaporator!', 'type' => 'text', 'sort_order' => 6]);
        $t->items()->create(['step' => 1, 'question' => 'Apa tindakan Anda jika terjadi selisih kas yang signifikan saat closing tutup buku bulanan?', 'type' => 'textarea', 'sort_order' => 7]);
        $t->items()->create(['step' => 1, 'question' => 'Software akuntansi apa yang paling Anda kuasai (Jurnal/Accurate/Odoo/SAP)?', 'type' => 'text', 'sort_order' => 8]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara Anda mengaudit validitas Klaim Biaya Perjalanan Dinas staf lapangan?', 'type' => 'textarea', 'sort_order' => 9]);
        $t->items()->create(['step' => 1, 'question' => 'Analisis: Mengapa fluktuasi harga BBM berdaruh besar pada margin profit Gula Kelapa?', 'type' => 'textarea', 'sort_order' => 10]);
        $t->items()->create(['step' => 1, 'question' => 'Pernah mengurus audit keuangan dari KAP (Kantor Akuntan Publik) eksternal?', 'type' => 'multiple_choice', 'options' => ['Ya', 'Tidak'], 'scoring_rules' => ['Ya' => 5, 'Tidak' => 0], 'sort_order' => 11]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana Anda menyusun Budget tahunan untuk unit Sertifikasi Organik?', 'type' => 'textarea', 'sort_order' => 12]);
        $t->items()->create(['step' => 1, 'question' => 'Apa itu LC (Letter of Credit) dan dokumen apa saja yang harus disiapkan untuk pencairannya?', 'type' => 'textarea', 'sort_order' => 13]);
        $t->items()->create(['step' => 1, 'question' => 'Mahir menggunakan Pivot Table & VLOOKUP di Microsoft Excel?', 'type' => 'multiple_choice', 'options' => ['Ya', 'Kurang'], 'scoring_rules' => ['Ya' => 5, 'Kurang' => 2], 'sort_order' => 14]);
        $t->items()->create(['step' => 1, 'question' => 'Siap bekerja lembur pada periode pelaporan pajak tahunan?', 'type' => 'multiple_choice', 'options' => ['Ya, Siap', 'Hanya Jika Mendesak'], 'scoring_rules' => ['Ya, Siap' => 5, 'Hanya Jika Mendesak' => 3], 'sort_order' => 15]);
    }

    private function seedProduction() {
        $t = QuestionnaireTemplate::create(['name' => 'Production - Processing Management', 'description' => 'SOP Pengolahan Gula Semut, Gula Cair, & Standar Higiene.']);
        
        $t->items()->create(['step' => 1, 'question' => 'Jelaskan urutan proses kristalisasi nira cair menjadi gula semut yang berbutir halus secara teknis!', 'type' => 'textarea', 'sort_order' => 1]);
        $q2 = $t->items()->create(['step' => 1, 'question' => 'Pernah menggunakan mesin Granulator otomatis?', 'type' => 'multiple_choice', 'options' => ['Ya', 'Tidak'], 'scoring_rules' => ['Ya' => 5, 'Tidak' => 0], 'sort_order' => 2]);
        $t->items()->create(['parent_item_id' => $q2->id, 'step' => 1, 'question' => 'Bagaimana cara Anda menaikkan efisiensi mesin tersebut agar rendemen maksimal?', 'type' => 'textarea', 'sort_order' => 3, 'logic_rules' => ['trigger_value' => 'Ya']]);
        
        $t->items()->create(['step' => 1, 'question' => 'Berapa suhu ideal pengeringan (drying) agar Gula Kelapa tidak mengalami perubahan warna menjadi gosong?', 'type' => 'text', 'sort_order' => 4]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara Anda menangani nira yang sudah terlanjur asam agar tidak merusak seluruh batch produksi?', 'type' => 'textarea', 'sort_order' => 5]);
        $t->items()->create(['step' => 1, 'question' => 'Apa tindakan preventif Anda untuk mencegah adanya kontaminasi serangga/semut di area pengemasan?', 'type' => 'textarea', 'sort_order' => 6]);
        $t->items()->create(['step' => 1, 'question' => 'Jelaskan alur pencucian peralatan masak sesuai standar Food Safety GMP!', 'type' => 'textarea', 'sort_order' => 7]);
        $q8 = $t->items()->create(['step' => 1, 'question' => 'Paham mengenai sistem manajemen shift untuk operator pabrik?', 'type' => 'multiple_choice', 'options' => ['Ya', 'Tidak'], 'scoring_rules' => ['Ya' => 5, 'Tidak' => 0], 'sort_order' => 8]);
        $t->items()->create(['parent_item_id' => $q8->id, 'step' => 1, 'question' => 'Bagaimana cara Anda mengatur rotasi jika 30% operator absen serentak?', 'type' => 'textarea', 'sort_order' => 9, 'logic_rules' => ['trigger_value' => 'Ya']]);
        
        $t->items()->create(['step' => 1, 'question' => 'Berapa rata-rata kapasitas produksi harian (Ton/Day) yang pernah Anda kelola?', 'type' => 'text', 'sort_order' => 10]);
        $t->items()->create(['step' => 1, 'question' => 'Apa indikator Anda untuk menentukan bahwa kayu bakar sudah benar-benar kering dan layak digunakan tungku?', 'type' => 'textarea', 'sort_order' => 11]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara menekan angka barang reject di bagian pengayakan (sieving)?', 'type' => 'textarea', 'sort_order' => 12]);
        $t->items()->create(['step' => 1, 'question' => 'Sebutkan 3 jenis APD wajib yang harus digunakan di area dapur pemasakan nira!', 'type' => 'text', 'sort_order' => 13]);
        $t->items()->create(['step' => 1, 'question' => 'Apa itu "Rendemen" dan bagaimana cara Anda menghitungnya secara akurat?', 'type' => 'textarea', 'sort_order' => 14]);
        $t->items()->create(['step' => 1, 'question' => 'Siap bekerja dalam lingkungan pabrik yang bersuhu tinggi dan lembab?', 'type' => 'multiple_choice', 'options' => ['Sangat Siap', 'Keberatan'], 'scoring_rules' => ['Sangat Siap' => 5, 'Keberatan' => 0], 'sort_order' => 15]);
    }

    private function seedPurchasing() {
        $t = QuestionnaireTemplate::create(['name' => 'Purchasing - Raw Material Integrity', 'description' => 'Pengadaan nira berkualitas, bahan bakar biomassa, & kemasan.']);
        
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara Anda menyeleksi supplier Manggar (Laris) untuk memastikan kesinambungan stok nira?', 'type' => 'textarea', 'sort_order' => 1]);
        $q2 = $t->items()->create(['step' => 1, 'question' => 'Pernah melakukan audit langsung ke gudang vendor kemasan plastik?', 'type' => 'multiple_choice', 'options' => ['Ya', 'Belum'], 'scoring_rules' => ['Ya' => 5, 'Belum' => 0], 'sort_order' => 2]);
        $t->items()->create(['parent_item_id' => $q2->id, 'step' => 1, 'question' => 'Poin apa saja yang Anda cek untuk memastikan standar Food Grade terpenuhi?', 'type' => 'textarea', 'sort_order' => 3, 'logic_rules' => ['trigger_value' => 'Ya']]);
        
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana strategi negosiasi Anda agar tetap mendapatkan harga bahan bakar murah namun kualitas kayu stabil?', 'type' => 'textarea', 'sort_order' => 4]);
        $t->items()->create(['step' => 1, 'question' => 'Apa tindakan Anda jika vendor utama tiba-tiba menaikkan harga 20% secara sepihak?', 'type' => 'textarea', 'sort_order' => 5]);
        $t->items()->create(['step' => 1, 'question' => 'Jelaskan konsep "Safety Stock" untuk pengadaan Kayu Bakar di musim hujan!', 'type' => 'textarea', 'sort_order' => 6]);
        $t->items()->create(['step' => 1, 'question' => 'Mampu mengurus dokumen import suku cadang mesin pabrik dari China/Eropa?', 'type' => 'multiple_choice', 'options' => ['Pernah', 'Belum'], 'scoring_rules' => ['Pernah' => 5, 'Belum' => 0], 'sort_order' => 7]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara Anda mencegah adanya praktik "Kick-back" atau suap dari supplier?', 'type' => 'textarea', 'sort_order' => 8]);
        $t->items()->create(['step' => 1, 'question' => 'Sebutkan tool atau software pengadaan (E-Procurement) yang pernah Anda gunakan!', 'type' => 'text', 'sort_order' => 9]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana Anda mengelola hubungan (Relationship) dengan pengepul nira lokal agar tetap loyal?', 'type' => 'textarea', 'sort_order' => 10]);
        $t->items()->create(['step' => 1, 'question' => 'Seberapa sering Anda memperbarui Master Vendor List perusahaan?', 'type' => 'multiple_choice', 'options' => ['Tiap Semester', 'Tiap Tahun', 'Tidak Tentu'], 'scoring_rules' => ['Tiap Semester' => 5, 'Tiap Tahun' => 3, 'Tidak Tentu' => 0], 'sort_order' => 11]);
        $t->items()->create(['step' => 1, 'question' => 'Apa itu dokumen Letter of Guarantee (LoG) dan mengapa penting bagi Purchasing?', 'type' => 'textarea', 'sort_order' => 12]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara Anda memverifikasi keaslian penawaran harga dari vendor baru?', 'type' => 'textarea', 'sort_order' => 13]);
        $t->items()->create(['step' => 1, 'question' => 'Apa tindakan anda jika barang yang datang tidak sesuai dengan PO (Purchase Order)?', 'type' => 'textarea', 'sort_order' => 14]);
        $t->items()->create(['step' => 1, 'question' => 'Bersedia melakukan kunjungan lapangan berkala ke daerah pelosok untuk riset vendor?', 'type' => 'multiple_choice', 'options' => ['Sangat Bersedia', 'Keberatan'], 'scoring_rules' => ['Sangat Bersedia' => 5, 'Keberatan' => 0], 'sort_order' => 15]);
    }

    private function seedQA() {
        $t = QuestionnaireTemplate::create(['name' => 'QA - Standards & Compliance', 'description' => 'Penjaminan mutu produk (HACCP) & Kepatuhan Sertifikasi Organik.']);
        
        $t->items()->create(['step' => 1, 'question' => 'Jelaskan alur "Mock Recall" (Simulasi Penarikan Produk) yang benar menurut standar BRC/HACCP!', 'type' => 'textarea', 'sort_order' => 1]);
        $q2 = $t->items()->create(['step' => 1, 'question' => 'Paham mengenai Critical Control Point (CCP) pada lini pengayaan gula semut?', 'type' => 'multiple_choice', 'options' => ['Ya', 'Tidak'], 'scoring_rules' => ['Ya' => 5, 'Tidak' => 0], 'sort_order' => 2]);
        $t->items()->create(['parent_item_id' => $q2->id, 'step' => 1, 'question' => 'Apa batas kritis (Critical Limit) yang Anda tetapkan di titik tersebut?', 'type' => 'text', 'sort_order' => 3, 'logic_rules' => ['trigger_value' => 'Ya']]);
        
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara Anda menindaklanjuti temuan "Positif Residua Pestisida" pada nira dari satu desa binaan?', 'type' => 'textarea', 'sort_order' => 4]);
        $t->items()->create(['step' => 1, 'question' => 'Apa perbedaan antara audit ICS (Internal Control System) dengan audit Unit Pengolahan?', 'type' => 'textarea', 'sort_order' => 5]);
        $t->items()->create(['step' => 1, 'question' => 'Sebutkan 5 parameter utama dalam Audit Higiene Karyawan!', 'type' => 'text', 'sort_order' => 6]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana Anda mencegah kontaminasi fisik berupa kotoran logam dari mesin ke produk akhir?', 'type' => 'textarea', 'sort_order' => 7]);
        $t->items()->create(['step' => 1, 'question' => 'Apa itu "Batch Number" dan bagaimana cara Anda menyusun sistem penomorannya?', 'type' => 'text', 'sort_order' => 8]);
        $t->items()->create(['step' => 1, 'question' => 'Pernah mengelola manajemen keluhan pelanggan (Customer Complaint Review)?', 'type' => 'multiple_choice', 'options' => ['Pernah', 'Belum'], 'scoring_rules' => ['Pernah' => 5, 'Belum' => 0], 'sort_order' => 9]);
        $t->items()->create(['step' => 1, 'question' => 'Jelaskan prosedur pemeriksaan "Sanitasi Pre-Operational" setiap pagi di pabrik!', 'type' => 'textarea', 'sort_order' => 10]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara menguji efektivitas proses pemanasan nira cair sebelum dikristalisasi?', 'type' => 'textarea', 'sort_order' => 11]);
        $t->items()->create(['step' => 1, 'question' => 'Sebutkan 3 jenis bahaya (Hazards) biologis yang sering muncul di pabrik gula kelapa!', 'type' => 'text', 'sort_order' => 12]);
        $t->items()->create(['step' => 1, 'question' => 'Berapa persen tingkat kelembapan (Relative Humidity) maksimal untuk gudang produk jadi?', 'type' => 'text', 'sort_order' => 13]);
        $t->items()->create(['step' => 1, 'question' => 'Mampu memberikan pelatihan (Training) Food Safety kepada para pekerja pabrik?', 'type' => 'multiple_choice', 'options' => ['Sangat Mampu', 'Kurang'], 'scoring_rules' => ['Sangat Mampu' => 5, 'Kurang' => 0], 'sort_order' => 14]);
        $t->items()->create(['step' => 1, 'question' => 'Siap bertanggung jawab menghentikan produksi jika standar mutu tidak terpenuhi?', 'type' => 'multiple_choice', 'options' => ['Siap', 'Menunggu Atasan'], 'scoring_rules' => ['Siap' => 5, 'Menunggu Atasan' => 0], 'sort_order' => 15]);
    }

    private function seedQC() {
        $t = QuestionnaireTemplate::create(['name' => 'QC - Lab & Field Inspector', 'description' => 'Pengujian brix, sulfit, kadar air, & spesifikasi fisik produk.']);
        
        $t->items()->create(['step' => 1, 'question' => 'Berapa standar maksimal Moisture Content (Kadar Air) untuk Gula Semut kualitas Ekspor?', 'type' => 'text', 'sort_order' => 1]);
        $q2 = $t->items()->create(['step' => 1, 'question' => 'Lancar menggunakan alat Moisture Analyzer (Infrared/Halogen)?', 'type' => 'multiple_choice', 'options' => ['Lancar', 'Belum'], 'scoring_rules' => ['Lancar' => 5, 'Belum' => 0], 'sort_order' => 2]);
        $t->items()->create(['parent_item_id' => $q2->id, 'step' => 1, 'question' => 'Sebutkan merk alat dan pengaturan suhu yang biasa Anda gunakan!', 'type' => 'text', 'sort_order' => 3, 'logic_rules' => ['trigger_value' => 'Lancar']]);
        
        $t->items()->create(['step' => 1, 'question' => 'Jelaskan cara deteksi residu Sulfit pada nira menggunakan reagen kimia secara cepat!', 'type' => 'textarea', 'sort_order' => 4]);
        $t->items()->create(['step' => 1, 'question' => 'Apa itu standar Mesh 14-16 dan bagaimana cara Anda melakukan pengetesannya?', 'type' => 'textarea', 'sort_order' => 5]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana prosedur pengambilan sampel (Sampling) dari sebuah kontainer 20ft?', 'type' => 'textarea', 'sort_order' => 6]);
        $t->items()->create(['step' => 1, 'question' => 'Apa tindakan Anda jika menemukan hasil uji derajat Brix nira hanya 12%?', 'type' => 'textarea', 'sort_order' => 7]);
        $t->items()->create(['step' => 1, 'question' => 'Jelaskan parameter uji sensoris (Organoleptik) untuk membedakan gula kelapa vs gula aren!', 'type' => 'textarea', 'sort_order' => 8]);
        $t->items()->create(['step' => 1, 'question' => 'Seberapa sering kalibrasi Timbangan Digital harus dilakukan di area gudang?', 'type' => 'multiple_choice', 'options' => ['Tiap Hari', 'Seminggu Sekali', 'Sebulan Sekali'], 'scoring_rules' => ['Tiap Hari' => 5, 'Seminggu Sekali' => 3, 'Sebulan Sekali' => 1], 'sort_order' => 9]);
        $t->items()->create(['step' => 1, 'question' => 'Apa itu "Insoluble Matter" dan mengapa ini penting bagi kualitas ekspor?', 'type' => 'textarea', 'sort_order' => 10]);
        $t->items()->create(['step' => 1, 'question' => 'Paham mengenai cara pengetesan residu Pestisida secara kualitatif di lapangan?', 'type' => 'multiple_choice', 'options' => ['Ya', 'Tidak'], 'scoring_rules' => ['Ya' => 5, 'Tidak' => 0], 'sort_order' => 11]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara Anda melaporkan temuan "Barang Tidak Standar" kepada atasan dan tim produksi?', 'type' => 'textarea', 'sort_order' => 12]);
        $t->items()->create(['step' => 1, 'question' => 'Siap bekerja mobile ke area desa untuk audit dapur penderes nira?', 'type' => 'multiple_choice', 'options' => ['Siap', 'Tidak'], 'scoring_rules' => ['Siap' => 5, 'Tidak' => 0], 'sort_order' => 13]);
        $t->items()->create(['step' => 1, 'question' => 'Apa itu standar warna L*a*b* dan bagaimana implementasinya pada produk gula?', 'type' => 'textarea', 'sort_order' => 14]);
        $t->items()->create(['step' => 1, 'question' => 'Lampirkan sertifikat pelatihan teknis laboratorium yang pernah Anda ikuti!', 'type' => 'text', 'sort_order' => 15]);
    }

    private function seedExim() {
        $t = QuestionnaireTemplate::create(['name' => 'Exim - Global Export Regulation', 'description' => 'Legalitas ekspor, PIB/PEB, Phytosanitary, & Logistik Internasional.']);
        
        $t->items()->create(['step' => 1, 'question' => 'Apa perbedaan antara prosedur ekspor General Cargo vs Food Cargo (Organic Certification)?', 'type' => 'textarea', 'sort_order' => 1]);
        $q2 = $t->items()->create(['step' => 1, 'question' => 'Biasa mengurus dokumen "V-Legal" (SVLK) untuk pallet kayu ekspor?', 'type' => 'multiple_choice', 'options' => ['Sering', 'Belum'], 'scoring_rules' => ['Sering' => 5, 'Belum' => 0], 'sort_order' => 2]);
        $t->items()->create(['parent_item_id' => $q2->id, 'step' => 1, 'question' => 'Melalui portal mana Anda biasanya mengajukan permohonan tersebut?', 'type' => 'text', 'sort_order' => 3, 'logic_rules' => ['trigger_value' => 'Sering']]);
        
        $t->items()->create(['step' => 1, 'question' => 'Jelaskan alur perolehan SKA (Surat Keterangan Asal) atau COO Form A melalui portal e-SKA!', 'type' => 'textarea', 'sort_order' => 4]);
        $t->items()->create(['step' => 1, 'question' => 'Apa itu Phytosanitary Certificate dan mengapa sangat vital bagi ekspor gula kelapa?', 'type' => 'textarea', 'sort_order' => 5]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana strategi meminimalkan biaya Demurrage dan Detention saat barang di pelabuhan?', 'type' => 'textarea', 'sort_order' => 6]);
        $t->items()->create(['step' => 1, 'question' => 'Paham mengenai regulasi ekspor ke Amerika Serikat (FDA/FSVP Registration)?', 'type' => 'multiple_choice', 'options' => ['Sangat Paham', 'Dasar', 'Tidak'], 'scoring_rules' => ['Sangat Paham' => 5, 'Dasar' => 2, 'Tidak' => 0], 'sort_order' => 7]);
        $t->items()->create(['step' => 1, 'question' => 'Jelaskan perbedaan Incoterms FOB vs CIF dari sisi tanggung jawab asuransi kargo!', 'type' => 'textarea', 'sort_order' => 8]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara Anda berkoordinasi dengan Forwarder saat terjadi "Peak Season" (Kelangkaan Kontainer)?', 'type' => 'textarea', 'sort_order' => 9]);
        $t->items()->create(['step' => 1, 'question' => 'Mampu berkomunikasi bahasa Inggris aktif (E-mail & Call) dengan Buyer asing?', 'type' => 'multiple_choice', 'options' => ['Ya, Lancar', 'Hanya Tulisan', 'Tidak Bisa'], 'scoring_rules' => ['Ya, Lancar' => 5, 'Hanya Tulisan' => 2, 'Tidak Bisa' => 0], 'sort_order' => 10]);
        $t->items()->create(['step' => 1, 'question' => 'Sebutkan 3 dokumen wajib yang diminta Buyer saat melakukan "Negotiation of Documents" di Bank!', 'type' => 'text', 'sort_order' => 11]);
        $t->items()->create(['step' => 1, 'question' => 'Apa itu HS Code untuk Coconut Sugar dan Gula Aren Bubuk?', 'type' => 'text', 'sort_order' => 12]);
        $t->items()->create(['step' => 1, 'question' => 'Pernah menangani masalah "Red Channel" (Pemeriksaan Fisik Lapangan) oleh Bea Cukai?', 'type' => 'multiple_choice', 'options' => ['Ya, Pernah', 'Belum'], 'scoring_rules' => ['Ya, Pernah' => 5, 'Belum' => 0], 'sort_order' => 13]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara Anda memastikan pallet kayu yang digunakan bebas hama (Fumigasi)?', 'type' => 'textarea', 'sort_order' => 14]);
        $t->items()->create(['step' => 1, 'question' => 'Sanggup standby memantau proses "Pemuatan" (Stuffing) kontainer di malam hari?', 'type' => 'multiple_choice', 'options' => ['Siap', 'Hanya Jam Kerja'], 'scoring_rules' => ['Siap' => 5, 'Hanya Jam Kerja' => 2], 'sort_order' => 15]);
    }

    private function seedHR() {
        $t = QuestionnaireTemplate::create(['name' => 'HR - People & Culture Development', 'description' => 'Budaya kerja organik, manajemen pekerja lapangan, & legalitas.']);
        
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara Anda menanggulangi gap generasi antara Penderes Senior (Konservatif) dengan Pengawas Muda di lapangan?', 'type' => 'textarea', 'sort_order' => 1]);
        $q2 = $t->items()->create(['step' => 1, 'question' => 'Paham mengenai regulasi BPJS Ketenagakerjaan untuk sektor BPU (Bukan Penerima Upah) bagi petani?', 'type' => 'multiple_choice', 'options' => ['Ya', 'Tidak'], 'scoring_rules' => ['Ya' => 5, 'Tidak' => 0], 'sort_order' => 2]);
        $t->items()->create(['parent_item_id' => $q2->id, 'step' => 1, 'question' => 'Apa manfaat utama program ini untuk meminimalkan risiko perusahaan saat terjadi kecelakaan panjat pohon?', 'type' => 'textarea', 'sort_order' => 3, 'logic_rules' => ['trigger_value' => 'Ya']]);
        
        $t->items()->create(['step' => 1, 'question' => 'Sebutkan strategi rekrutmen Anda untuk mencari tenaga QC yang memiliki ketelitian sangat tinggi (High Attention to Detail)!', 'type' => 'textarea', 'sort_order' => 4]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana Anda merancang program pelatihan (Training) Higiene untuk pekerja yang masih terbiasa bekerja tradisional?', 'type' => 'textarea', 'sort_order' => 5]);
        $t->items()->create(['step' => 1, 'question' => 'Apa kebijakan HR Anda dalam menangani kasus "Gratifikasi" antar Purchasing dengan Supplier?', 'type' => 'textarea', 'sort_order' => 6]);
        $t->items()->create(['step' => 1, 'question' => 'Jelaskan alur pembuatan PKWT (Perjanjian Kerja Waktu Tertentu) sesuai aturan terbaru UU Cipta Kerja!', 'type' => 'textarea', 'sort_order' => 7]);
        $t->items()->create(['step' => 1, 'question' => 'Pernah mengelola manajemen konflik massal antar kelompok penderes di desa binaan?', 'type' => 'multiple_choice', 'options' => ['Pernah', 'Ide Bagus'], 'scoring_rules' => ['Pernah' => 5, 'Ide Bagus' => 2], 'sort_order' => 8]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara Anda menaikkan Engagement pekerja pabrik tanpa harus selalu menaikkan gaji pokok?', 'type' => 'textarea', 'sort_order' => 9]);
        $t->items()->create(['step' => 1, 'question' => 'Apa tool HRIS yang menurut Anda paling efektif untuk mengelola absensi di area pabrik?', 'type' => 'text', 'sort_order' => 10]);
        $t->items()->create(['step' => 1, 'question' => 'Mampu menyusun SOP Penilaian Karyawan (Performance Appraisal) secara mandiri?', 'type' => 'multiple_choice', 'options' => ['Sangat Mampu', 'Kurang'], 'scoring_rules' => ['Sangat Mampu' => 5, 'Kurang' => 0], 'sort_order' => 11]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana visi Anda untuk menciptakan lingkungan kerja yang berkelanjutan (Sustainability) di HBM?', 'type' => 'textarea', 'sort_order' => 12]);
        $t->items()->create(['step' => 1, 'question' => 'Sebutkan 3 soft-skill utama yang wajib dimiliki oleh seorang Admin Gudang Gula!', 'type' => 'text', 'sort_order' => 13]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana Anda memastikan kesejahteraan sosial petani berdampak pada loyalitas pasokan nira mereka?', 'type' => 'textarea', 'sort_order' => 14]);
        $t->items()->create(['step' => 1, 'question' => 'Bersedia ditempatkan di Head Office (HO) atau Factory (FAC) sesuai kebutuhan dinamis perusahaan?', 'type' => 'multiple_choice', 'options' => ['Sangat Bersedia', 'Keberatan'], 'scoring_rules' => ['Sangat Bersedia' => 5, 'Keberatan' => 0], 'sort_order' => 15]);
    }

    private function seedIntegrityLogic() {
        $t = QuestionnaireTemplate::create(['name' => 'Integrity & Advanced Problem Solving (Level 5)', 'description' => 'Dilema Integritas Manajerial Tingkat Tinggi (CHAIN LEVEL 5).']);
        
        $q1 = $t->items()->create(['step' => 1, 'question' => 'Anda menemukan indikasi tim audit lapangan menerima suap suap oleh pengepul. Respon anda?', 'type' => 'multiple_choice', 'options' => ['Laporkan ke Direksi', 'Selesaikan secara Kekeluargaan'], 'scoring_rules' => ['Laporkan ke Direksi' => 5, 'Selesaikan secara Kekeluargaan' => 0], 'sort_order' => 1]);
        $q2 = $t->items()->create(['parent_item_id' => $q1->id, 'step' => 1, 'question' => 'Jika Direksi meminta Anda diam saja karena pelaku adalah kerabatnya?', 'type' => 'multiple_choice', 'options' => ['Tetap Ajukan Laporan Resmi', 'Mundur & Abaikan'], 'scoring_rules' => ['Tetap Ajukan Laporan Resmi' => 5, 'Mundur & Abaikan' => 0], 'sort_order' => 2, 'logic_rules' => ['trigger_value' => 'Laporkan ke Direksi']]);
        $q3 = $t->items()->create(['parent_item_id' => $q2->id, 'step' => 1, 'question' => 'Anda diancam pemecatan hari ini jika tidak mencabut laporan tersebut?', 'type' => 'multiple_choice', 'options' => ['Siap Dipecat', 'Terpaksa Cabut Laporan'], 'scoring_rules' => ['Siap Dipecat' => 5, 'Terpaksa Cabut Laporan' => 0], 'sort_order' => 3, 'logic_rules' => ['trigger_value' => 'Tetap Ajukan Laporan Resmi']]);
        $q4 = $t->items()->create(['parent_item_id' => $q3->id, 'step' => 1, 'question' => 'Setelah dipecat, pelaku menawarkan dana "Tutup Mulut" yang sangat besar agar Anda tidak melapor ke lembaga audit eksternal. Sikap Anda?', 'type' => 'multiple_choice', 'options' => ['Tolak dengan Tegas', 'Terima'], 'scoring_rules' => ['Tolak dengan Tegas' => 5, 'Terima' => 0], 'sort_order' => 4, 'logic_rules' => ['trigger_value' => 'Siap Dipecat']]);
        $q5 = $t->items()->create(['parent_item_id' => $q4->id, 'step' => 1, 'question' => 'Jelaskan mengapa Anda memilih menjaga nama baik standar Organik dibanding materi (uang)?', 'type' => 'textarea', 'sort_order' => 5, 'logic_rules' => ['trigger_value' => 'Tolak dengan Tegas']]);

        // Additional deep questions
        $t->items()->create(['step' => 1, 'question' => 'Apa filosofi Anda mengenai "Keseimbangan antara Profit vs Integritas Audit"?', 'type' => 'textarea', 'sort_order' => 6]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana cara Anda memimpin tim dlm situasi krisis etika di perusahaan?', 'type' => 'textarea', 'sort_order' => 7]);
        $q8 = $t->items()->create(['step' => 1, 'question' => 'Pernah menolak tekanan atasan demi mematuhi standar SOP?', 'type' => 'multiple_choice', 'options' => ['Pernah', 'Belum'], 'scoring_rules' => ['Pernah' => 5, 'Belum' => 0], 'sort_order' => 8]);
        $t->items()->create(['parent_item_id' => $q8->id, 'step' => 1, 'question' => 'Sebutkan contoh kasusnya!', 'type' => 'textarea', 'sort_order' => 9, 'logic_rules' => ['trigger_value' => 'Pernah']]);
        $t->items()->create(['step' => 1, 'question' => 'Apa tindakan Anda jika melihat rekan sejawat memalsukan tanda tangan penderes?', 'type' => 'textarea', 'sort_order' => 10]);
        $t->items()->create(['step' => 1, 'question' => 'Bagaimana Anda menyikapi budaya "Wajar" menerima hadiah dari vendor?', 'type' => 'textarea', 'sort_order' => 11]);
        $t->items()->create(['step' => 1, 'question' => 'Sebutkan 3 nilai moral utama yang harus dimiliki seorang Manajer di HBM!', 'type' => 'text', 'sort_order' => 12]);
        $t->items()->create(['step' => 1, 'question' => 'Mampukah Anda tetap bekerja profesional di bawah pimpinan yang tidak kompeten?', 'type' => 'multiple_choice', 'options' => ['Mampu', 'Lebih Baik Resign'], 'scoring_rules' => ['Mampu' => 5, 'Lebih Baik Resign' => 0], 'sort_order' => 13]);
        $t->items()->create(['step' => 1, 'question' => 'Apa definisi kesuksesan bagi seorang auditor organik menurut Anda?', 'type' => 'textarea', 'sort_order' => 14]);
        $t->items()->create(['step' => 1, 'question' => 'Ceritakan pengalaman tersulit Anda dlm menjaga kejujuran data lapangan!', 'type' => 'textarea', 'sort_order' => 15]);
    }
}
