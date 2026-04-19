<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Master data and Users
        $this->call([
            DepartmentSeeder::class,
            MasterDataSeeder::class,
            UserSeeder::class,
        ]);

        // Mock System Data
        $this->call([
            QuestionnaireTemplateSeeder::class,
            CampaignSeeder::class,
            ApplicantSeeder::class,
        ]);
    }
}
