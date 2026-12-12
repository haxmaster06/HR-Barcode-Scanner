<?php

namespace Tests\Feature;

use App\Http\Controllers\ApplicationController;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/**
 * Filter gender & pendidikan di daftar pelamar (ApplicationController@index).
 *
 * Skema dibuat manual: migrasi `add_interviewing_status` memakai ALTER ... MODIFY
 * (khusus MySQL), jadi RefreshDatabase gagal di sqlite :memory:.
 *
 * JANGAN jalankan di container produksi (hbm-hrsc-backend): DB_CONNECTION=mysql
 * dari docker-compose mengalahkan nilai sqlite di phpunit.xml.
 */
class ApplicantFilterTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Schema::create('education_levels', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->integer('level');
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });
        Schema::create('campaigns', function (Blueprint $t) {
            $t->id();
            $t->string('title');
            $t->timestamps();
        });
        Schema::create('questions', function (Blueprint $t) {
            $t->id();
        });
        Schema::create('answers', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('applicant_id');
            $t->unsignedBigInteger('question_id');
        });
        Schema::create('applicants', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('campaign_id');
            $t->string('name');
            $t->string('email');
            $t->string('gender')->nullable();
            $t->string('education')->nullable();
            $t->unsignedBigInteger('education_level_id')->nullable();
            $t->json('metadata')->nullable();
            $t->timestamps();
        });
    }

    /** Nama pelamar (urut abjad) yang lolos filter. */
    private function names(array $query): array
    {
        $request = Request::create('/api/applicants', 'GET', $query + ['per_page' => 50]);
        $data = app(ApplicationController::class)->index($request)->getData(true)['data'];

        return collect($data)->pluck('name')->sort()->values()->all();
    }

    public function test_filter_gender_dan_pendidikan(): void
    {
        DB::table('education_levels')->insert([
            ['id' => 3, 'name' => 'SMA/SMK', 'level' => 3],
            ['id' => 6, 'name' => 'D3', 'level' => 6],
            ['id' => 7, 'name' => 'D4/S1', 'level' => 7],
        ]);
        DB::table('campaigns')->insert(['id' => 1, 'title' => 'Staff']);

        $rows = [
            ['Ani', 'female', 'D3', 6],
            ['Budi', 'male', 'D4/S1', 7],
            ['Citra', 'female', 'SMA/SMK', 3],
            ['Dedi', null, 'D4/S1', null],          // baris lama: belum punya FK jenjang
            ['Eko', 'male', 'S1 Pertanian', null],  // teks bebas: tidak cocok jenjang mana pun
        ];
        foreach ($rows as [$name, $gender, $education, $levelId]) {
            DB::table('applicants')->insert([
                'campaign_id' => 1,
                'name' => $name,
                'email' => strtolower($name) . '@example.test',
                'gender' => $gender,
                'education' => $education,
                'education_level_id' => $levelId,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        $this->assertSame(['Ani', 'Citra'], $this->names(['gender' => 'female']));
        $this->assertSame(['Budi', 'Eko'], $this->names(['gender' => 'male']));
        $this->assertCount(5, $this->names(['gender' => 'lainnya']), 'nilai gender asing diabaikan');

        $this->assertSame(['Ani', 'Budi', 'Dedi'], $this->names(['education_levels' => '6,7']), 'Dedi lolos via fallback nama');
        $this->assertSame(['Budi'], $this->names(['education_levels' => '7', 'gender' => 'male']));
        $this->assertCount(5, $this->names(['education_levels' => 'abc,,0']), 'id tidak valid = tanpa filter');
    }
}
