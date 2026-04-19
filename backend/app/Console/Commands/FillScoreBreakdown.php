<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Applicant;

class FillScoreBreakdown extends Command
{
    protected $signature = 'app:fill-score-breakdown';
    protected $description = 'Fill score_breakdown and executive_summary for applicants that are missing them';

    public function handle(): void
    {
        $this->info('Filling score_breakdown and executive_summary for applicants...');

        $applicants = Applicant::with('campaign')->get();
        $countBreakdown = 0;
        $countSummary = 0;

        foreach ($applicants as $applicant) {
            $metadata = $applicant->metadata ?? [];
            $updated = false;

            $totalScore = (int) ($applicant->score ?? 50);

            // --- Fill score_breakdown ---
            if (
                !isset($metadata['score_breakdown']) ||
                !is_array($metadata['score_breakdown']) ||
                array_sum($metadata['score_breakdown']) <= 0
            ) {
                $dynMax = 50; $expMax = 30; $eduMax = 10; $sklMax = 10;
                $dynScore = min($dynMax, max(0, (int) round($totalScore * ($dynMax / 100) * (rand(80, 120) / 100))));
                $expScore = min($expMax, max(0, (int) round($totalScore * ($expMax / 100) * (rand(80, 120) / 100))));
                $eduScore = min($eduMax, max(0, (int) round($totalScore * ($eduMax / 100) * (rand(80, 120) / 100))));
                $sklScore = max(0, min($sklMax, $totalScore - $dynScore - $expScore - $eduScore));

                $metadata['score_breakdown'] = [
                    'dynamic_questions' => $dynScore,
                    'experience' => $expScore,
                    'education' => $eduScore,
                    'skills' => $sklScore,
                ];
                $updated = true;
                $countBreakdown++;
            } else {
                $dynScore = $metadata['score_breakdown']['dynamic_questions'] ?? 0;
            }

            // --- Fill executive_summary ---
            if (empty($applicant->executive_summary)) {
                $position = $applicant->campaign->title ?? ($applicant->position_target ?? 'posisi terkait');
                $education = $applicant->education ?? 'pendidikan umum';
                $expYears = (int) ($applicant->experience_years ?? 0);
                $skills = is_array($applicant->skills) ? $applicant->skills : json_decode($applicant->skills ?? '[]', true);
                $skillsList = !empty($skills) ? implode(', ', $skills) : 'kompetensi umum';

                if ($totalScore >= 80) {
                    $templates = [
                        "Kandidat menunjukkan profil yang sangat kuat untuk posisi {$position}. Dengan latar belakang pendidikan {$education} dan pengalaman kerja selama {$expYears} tahun, kandidat memiliki kompetensi teknis yang unggul. Keahlian di bidang {$skillsList} sangat relevan dengan kebutuhan perusahaan. Skor teknis {$dynScore}/50 menunjukkan pemahaman mendalam terhadap proses kerja industri. Rekomendasi: Prioritaskan untuk tahap interview.",
                        "Profil kandidat menunjukkan kesesuaian yang tinggi dengan posisi {$position}. Kombinasi pendidikan {$education} dan pengalaman {$expYears} tahun di industri terkait memberikan fondasi yang solid. Penguasaan {$skillsList} menjadi nilai tambah signifikan. Evaluasi menyeluruh memberikan indikasi bahwa kandidat layak dipertimbangkan sebagai prioritas utama dalam proses seleksi.",
                        "Analisis komprehensif menunjukkan kandidat memiliki kapabilitas yang melebihi standar minimum untuk posisi {$position}. Skor evaluasi keseluruhan {$totalScore}/100 menempatkan kandidat di kategori teratas. Keahlian {$skillsList} serta rekam jejak {$expYears} tahun di bidang terkait menjadi keunggulan kompetitif. Sangat direkomendasikan untuk melanjutkan ke tahap selanjutnya.",
                    ];
                } elseif ($totalScore >= 60) {
                    $templates = [
                        "Kandidat memiliki potensi yang baik untuk posisi {$position}. Pendidikan {$education} memberikan dasar akademis yang memadai. Pengalaman {$expYears} tahun cukup relevan, meskipun perlu pendalaman lebih lanjut di beberapa area teknis. Keahlian {$skillsList} menjadi modal yang baik. Skor {$totalScore}/100 menunjukkan kandidat berada di level kompetitif menengah. Rekomendasi: Pertimbangkan untuk interview dengan catatan evaluasi tambahan.",
                        "Evaluasi otomatis menunjukkan profil kandidat yang cukup memenuhi kualifikasi untuk posisi {$position}. Dengan latar belakang {$education} dan pengalaman {$expYears} tahun, kandidat memiliki fondasi yang baik. Area yang perlu ditingkatkan meliputi kompetensi teknis spesifik. Keahlian di {$skillsList} merupakan aset positif. Disarankan untuk dipertimbangkan pada tahap seleksi berikutnya.",
                        "Kandidat menunjukkan kualifikasi menengah ke atas untuk posisi {$position}. Skor teknis {$dynScore}/50 mengindikasikan pemahaman yang cukup baik, namun masih ada ruang untuk peningkatan. Latar belakang pendidikan {$education} dan pengalaman {$expYears} tahun sejalan dengan kebutuhan posisi. Perlu verifikasi lebih lanjut melalui sesi interview untuk menilai soft skills dan culture fit.",
                    ];
                } else {
                    $templates = [
                        "Profil kandidat untuk posisi {$position} menunjukkan beberapa gap yang perlu diperhatikan. Meskipun memiliki pendidikan {$education}, pengalaman kerja {$expYears} tahun masih terbatas untuk kebutuhan posisi ini. Skor teknis {$dynScore}/50 mengindikasikan perlunya pengembangan kompetensi lebih lanjut di bidang {$skillsList}. Rekomendasi: Pertimbangkan untuk posisi entry-level atau program pelatihan.",
                        "Evaluasi menunjukkan kandidat masih memerlukan pengembangan signifikan untuk memenuhi kualifikasi penuh posisi {$position}. Skor keseluruhan {$totalScore}/100 berada di bawah rata-rata. Namun, keahlian dasar di {$skillsList} bisa menjadi fondasi untuk pertumbuhan jika diberikan mentoring yang tepat. Disarankan untuk dipertimbangkan pada kampanye rekrutmen yang lebih sesuai.",
                        "Hasil evaluasi otomatis menunjukkan ketidaksesuaian parsial antara profil kandidat dengan kebutuhan posisi {$position}. Area pendidikan ({$education}) dan pengalaman ({$expYears} tahun) belum sepenuhnya memenuhi standar minimum. Skor teknis {$dynScore}/50 perlu peningkatan substansial. Rekomendasi: Arsipkan untuk peluang di masa depan atau posisi dengan persyaratan lebih rendah.",
                    ];
                }

                $applicant->executive_summary = $templates[array_rand($templates)];
                $updated = true;
                $countSummary++;
            }

            if ($updated) {
                $applicant->metadata = $metadata;
                $applicant->save();
            }
        }

        $this->info("✅ Updated {$countBreakdown} score breakdowns, {$countSummary} executive summaries.");
    }
}
