<?php

use Illuminate\Database\Migrations\Migration;
use App\Models\MessageTemplate;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $interview = <<<'TXT'
Halo {nama},

Terima kasih telah melamar posisi {posisi}.

Kami ingin mengundang Anda untuk sesi interview
{hari} {tanggal}
Pukul {jam} WIB
Tempat {lokasi}

Demikian saya sampaikan.
Terima kasih
NB : Menggunakan pakaian bebas sopan rapi bersepatu.. Mohon balas YA jika bersedia dan balas TIDAK untuk tidak bersedia.

Terima kasih,
HR Team - HBM
TXT;

        $qualified = <<<'TXT'
Halo {nama},

Selamat! Setelah melalui proses seleksi, Anda dinyatakan *DITERIMA* untuk posisi {posisi}.

Tim HR kami akan segera menghubungi Anda kembali untuk membahas proses selanjutnya.

Terima kasih,
HR Team - HBM
TXT;

        $rejected = <<<'TXT'
Halo {nama},

Terima kasih telah melamar posisi *{posisi}*.

Maaf, kami lanjut dengan kandidat lain. Semoga sukses untuk karir Anda ke depannya.

Terima kasih,
HR Team - HBM
TXT;

        MessageTemplate::create([
            'name'              => 'Undangan Interview',
            'status'            => 'interviewing',
            'body'              => $interview,
            'default_time'      => '09:00',
            'default_lead_days' => 3,
            'is_default'        => true,
        ]);

        MessageTemplate::create([
            'name'       => 'Pemberitahuan Diterima',
            'status'     => 'qualified',
            'body'       => $qualified,
            'is_default' => true,
        ]);

        MessageTemplate::create([
            'name'       => 'Pemberitahuan Tidak Lolos',
            'status'     => 'rejected',
            'body'       => $rejected,
            'is_default' => true,
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        MessageTemplate::whereIn('name', [
            'Undangan Interview',
            'Pemberitahuan Diterima',
            'Pemberitahuan Tidak Lolos',
        ])->delete();
    }
};
