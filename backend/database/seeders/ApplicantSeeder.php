<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Faker\Factory as Faker;
use App\Models\Campaign;
use App\Models\Applicant;

class ApplicantSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $faker = Faker::create('id_ID');

        // Ambil semua Campaign yang aktif
        $campaignIds = Campaign::where('status', 'active')->pluck('id')->toArray();
        
        if (empty($campaignIds)) {
            $campaign = Campaign::create([
                'title' => 'Rekrutmen Massal Pabrik Gula Kelapa Organik HBM',
                'description' => 'Mencari talenta terbaik untuk lini produksi, quality control, dan agrikultur (Penyuluh Petani Nira) di wilayah Purwokerto dan sekitarnya.',
                'status' => 'active',
                'launched_at' => now()->subDays(30),
                'closed_at' => now()->addDays(30),
                'token' => 'HBM-MASS-01'
            ]);
            $campaignIds[] = $campaign->id;
        }

        $positions = [
            'Operator Mesin Kristalisasi',
            'QC Gula Semut Organik',
            'Penyuluh Petani Nira (Agronomist)',
            'Teknisi Maintenance Pabrik',
            'Supervisor Produksi',
            'Staf Pengepakan (Packaging)',
            'Kordinator Logistik & Gudang',
            'RnD Food Technologist',
            'HSE Officer (K3 Lingkungan)',
            'Admin Produksi'
        ];

        $skillsDb = [
            'HACCP', 'ISO 22000', 'Organic Certification', 'GMP', 'Quality Control', 
            'Mesin Sentrifugasi', 'Mesin Oven', 'Microsoft Excel', 'Data Entry',
            'Penyuluhan Petani', 'Pertanian Organik', 'Supply Chain', 'Maintenance Mesin Boiler',
            'First Aid', 'K3', 'Food Safety', 'Komunikasi Publik'
        ];

        $educations = ['SMA/SMK', 'D3 Teknik Mesin', 'D3 Teknologi Pangan', 'S1 Pertanian', 'S1 Teknologi Pertanian', 'S1 Teknik Industri', 'S1 Kimia / Biologi'];

        $statuses = ['pending', 'qualified', 'rejected'];

        $applicants = [];

        $this->command->info('Membuat 200 data kandidat untuk perusahaan manufaktur gula kelapa...');

        for ($i = 0; $i < 200; $i++) {
            $position = $faker->randomElement($positions);
            
            // Randomly select 2-4 skills
            $candidateSkills = $faker->randomElements($skillsDb, rand(2, 4));

            $education = $faker->randomElement($educations);
            $experience = (string) rand(0, 10);
            
            $address = $faker->address;
            $birthPlace = $faker->randomElement(['Purwokerto','Cilacap','Banyumas','Kebumen','Purbalingga']);
            $birthDate = $faker->dateTimeBetween('-40 years', '-18 years')->format('Y-m-d');
            $graduationMajor = $faker->randomElement([
                'Teknologi Pangan - IPB', 'Teknik Industri - UNSOED',
                'Agribisnis - UGM', 'Teknik Mesin - UNDIP',
                'Kimia Analisis - UNNES', 'Manajemen - UMP',
                'SMA/SMK - Jurusan IPA', 'SMA/SMK - Jurusan Teknik Mesin',
            ]);

            // Generate realistic score breakdown that sums to total
            $totalScore = rand(40, 98);
            $dynMax = 50; $expMax = 30; $eduMax = 10; $sklMax = 10;
            // Distribute proportionally with some randomness
            $dynScore = min($dynMax, max(0, (int) round($totalScore * ($dynMax / 100) * (rand(80, 120) / 100))));
            $expScore = min($expMax, max(0, (int) round($totalScore * ($expMax / 100) * (rand(80, 120) / 100))));
            $eduScore = min($eduMax, max(0, (int) round($totalScore * ($eduMax / 100) * (rand(80, 120) / 100))));
            // Adjust skills to make the total correct
            $sklScore = max(0, min($sklMax, $totalScore - $dynScore - $expScore - $eduScore));

            // Generate AI evaluation summary
            $skillsList = implode(', ', $candidateSkills);
            $expYears = (int) $experience;

            if ($totalScore >= 80) {
                $summaryTemplates = [
                    "Kandidat menunjukkan profil yang sangat kuat untuk posisi {$position}. Dengan latar belakang pendidikan {$education} ({$graduationMajor}) dan pengalaman kerja selama {$expYears} tahun, kandidat memiliki kompetensi teknis yang unggul. Keahlian di bidang {$skillsList} sangat relevan dengan kebutuhan perusahaan. Skor teknis {$dynScore}/50 menunjukkan pemahaman mendalam terhadap proses kerja industri. Rekomendasi: Prioritaskan untuk tahap interview.",
                    "Profil kandidat menunjukkan kesesuaian yang tinggi dengan posisi {$position}. Kombinasi pendidikan {$education} dan pengalaman {$expYears} tahun di industri terkait memberikan fondasi yang solid. Penguasaan {$skillsList} menjadi nilai tambah signifikan. Evaluasi menyeluruh memberikan indikasi bahwa kandidat layak dipertimbangkan sebagai prioritas utama dalam proses seleksi.",
                    "Analisis komprehensif menunjukkan kandidat memiliki kapabilitas yang melebihi standar minimum untuk posisi {$position}. Skor evaluasi keseluruhan {$totalScore}/100 menempatkan kandidat di kategori teratas. Keahlian {$skillsList} serta rekam jejak {$expYears} tahun di bidang terkait menjadi keunggulan kompetitif. Sangat direkomendasikan untuk melanjutkan ke tahap selanjutnya.",
                ];
            } elseif ($totalScore >= 60) {
                $summaryTemplates = [
                    "Kandidat memiliki potensi yang baik untuk posisi {$position}. Pendidikan {$education} ({$graduationMajor}) memberikan dasar akademis yang memadai. Pengalaman {$expYears} tahun cukup relevan, meskipun perlu pendalaman lebih lanjut di beberapa area teknis. Keahlian {$skillsList} menjadi modal yang baik. Skor {$totalScore}/100 menunjukkan kandidat berada di level kompetitif menengah. Rekomendasi: Pertimbangkan untuk interview dengan catatan evaluasi tambahan.",
                    "Evaluasi otomatis menunjukkan profil kandidat yang cukup memenuhi kualifikasi untuk posisi {$position}. Dengan latar belakang {$education} dan pengalaman {$expYears} tahun, kandidat memiliki fondasi yang baik. Area yang perlu ditingkatkan meliputi kompetensi teknis spesifik. Keahlian di {$skillsList} merupakan aset positif. Disarankan untuk dipertimbangkan pada tahap seleksi berikutnya.",
                    "Kandidat menunjukkan kualifikasi menengah ke atas untuk posisi {$position}. Skor teknis {$dynScore}/50 mengindikasikan pemahaman yang cukup baik, namun masih ada ruang untuk peningkatan. Latar belakang pendidikan {$education} dan pengalaman {$expYears} tahun sejalan dengan kebutuhan posisi. Perlu verifikasi lebih lanjut melalui sesi interview untuk menilai soft skills dan culture fit.",
                ];
            } else {
                $summaryTemplates = [
                    "Profil kandidat untuk posisi {$position} menunjukkan beberapa gap yang perlu diperhatikan. Meskipun memiliki pendidikan {$education}, pengalaman kerja {$expYears} tahun masih terbatas untuk kebutuhan posisi ini. Skor teknis {$dynScore}/50 mengindikasikan perlunya pengembangan kompetensi lebih lanjut di bidang {$skillsList}. Rekomendasi: Pertimbangkan untuk posisi entry-level atau program pelatihan.",
                    "Evaluasi menunjukkan kandidat masih memerlukan pengembangan signifikan untuk memenuhi kualifikasi penuh posisi {$position}. Skor keseluruhan {$totalScore}/100 berada di bawah rata-rata. Namun, keahlian dasar di {$skillsList} bisa menjadi fondasi untuk pertumbuhan jika diberikan mentoring yang tepat. Disarankan untuk dipertimbangkan pada kampanye rekrutmen yang lebih sesuai.",
                    "Hasil evaluasi otomatis menunjukkan ketidaksesuaian parsial antara profil kandidat dengan kebutuhan posisi {$position}. Area pendidikan ({$education}) dan pengalaman ({$expYears} tahun) belum sepenuhnya memenuhi standar minimum. Skor teknis {$dynScore}/50 perlu peningkatan substansial. Rekomendasi: Arsipkan untuk peluang di masa depan atau posisi dengan persyaratan lebih rendah.",
                ];
            }

            $executiveSummary = $faker->randomElement($summaryTemplates);

            $applicants[] = [
                'campaign_id' => $faker->randomElement($campaignIds),
                'name' => $faker->name,
                'email' => $faker->unique()->safeEmail,
                'phone' => $faker->phoneNumber,
                'address' => $address,
                'birth_place' => $birthPlace,
                'birth_date' => $birthDate,
                'graduation_major' => $graduationMajor,
                'photo_ktp' => null,
                'photo_self' => null,
                'document_cv' => null,
                'document_ijazah' => null,
                'document_sertifikat' => null,
                'position_target' => $position,
                'location' => $faker->city,
                'education' => $education,
                'experience_years' => $experience,
                'current_job_title' => $faker->boolean(70) ? $position . ' di perusahaan sebelumnya' : null,
                'skills' => json_encode($candidateSkills),
                'score' => $totalScore,
                'status' => $faker->randomElement($statuses),
                'executive_summary' => $executiveSummary,
                'metadata' => json_encode([
                    'source' => $faker->randomElement(['LinkedIn', 'Glints', 'JobStreet', 'Referensi Internal', 'Direct Walk-in']),
                    'expected_salary' => rand(30, 80) * 100000,
                    'willing_to_shift' => $faker->boolean(80),
                    'education' => $education,
                    'experience_years' => $experience,
                    'skills' => $candidateSkills,
                    'address' => $address,
                    'birth_place' => $birthPlace,
                    'birth_date' => $birthDate,
                    'graduation_major' => $graduationMajor,
                    'score_breakdown' => [
                        'dynamic_questions' => $dynScore,
                        'experience' => $expScore,
                        'education' => $eduScore,
                        'skills' => $sklScore,
                    ],
                ]),
                'submitted_at' => $faker->dateTimeBetween('-30 days', 'now'),
                'created_at' => now(),
                'updated_at' => now()
            ];
        }

        // Insert in chunks to optimize database queries
        foreach (array_chunk($applicants, 50) as $chunk) {
            DB::table('applicants')->insert($chunk);
        }

        $this->command->info('✅ Berhasil insert 200 kandidat!');
    }
}
