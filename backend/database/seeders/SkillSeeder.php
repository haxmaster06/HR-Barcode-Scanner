<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class SkillSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $skills = [
            // Technical Skills (IT)
            ['name' => 'PHP', 'category' => 'Technical'],
            ['name' => 'Laravel', 'category' => 'Technical'],
            ['name' => 'React', 'category' => 'Technical'],
            ['name' => 'Next.js', 'category' => 'Technical'],
            ['name' => 'Vue.js', 'category' => 'Technical'],
            ['name' => 'Node.js', 'category' => 'Technical'],
            ['name' => 'Python', 'category' => 'Technical'],
            ['name' => 'Java', 'category' => 'Technical'],
            ['name' => 'C++', 'category' => 'Technical'],
            ['name' => 'C#', 'category' => 'Technical'],
            ['name' => 'SQL', 'category' => 'Technical'],
            ['name' => 'NoSQL', 'category' => 'Technical'],
            ['name' => 'MongoDB', 'category' => 'Technical'],
            ['name' => 'MySQL', 'category' => 'Technical'],
            ['name' => 'PostgreSQL', 'category' => 'Technical'],
            ['name' => 'AWS', 'category' => 'Technical'],
            ['name' => 'Google Cloud', 'category' => 'Technical'],
            ['name' => 'Azure', 'category' => 'Technical'],
            ['name' => 'Docker', 'category' => 'Technical'],
            ['name' => 'Kubernetes', 'category' => 'Technical'],
            ['name' => 'CI/CD', 'category' => 'Technical'],
            ['name' => 'Git', 'category' => 'Technical'],
            ['name' => 'Agile', 'category' => 'Methodology'],
            ['name' => 'Scrum', 'category' => 'Methodology'],
            ['name' => 'SEO', 'category' => 'Marketing'],
            ['name' => 'Graphic Design', 'category' => 'Design'],
            ['name' => 'UI/UX Design', 'category' => 'Design'],

            // Soft Skills & Business
            ['name' => 'Communication', 'category' => 'Soft Skill'],
            ['name' => 'Leadership', 'category' => 'Soft Skill'],
            ['name' => 'Problem Solving', 'category' => 'Soft Skill'],
            ['name' => 'Teamwork', 'category' => 'Soft Skill'],
            ['name' => 'Time Management', 'category' => 'Soft Skill'],
            ['name' => 'Adaptability', 'category' => 'Soft Skill'],
            ['name' => 'Customer Service', 'category' => 'Business'],
            ['name' => 'Project Management', 'category' => 'Business'],
            ['name' => 'Data Analysis', 'category' => 'Business'],
            ['name' => 'Marketing', 'category' => 'Business'],
            ['name' => 'Sales', 'category' => 'Business'],
            ['name' => 'Accounting', 'category' => 'Business'],
            ['name' => 'Financial Analysis', 'category' => 'Business'],
            ['name' => 'Human Resources', 'category' => 'Business'],
            ['name' => 'Recruiting', 'category' => 'Business'],
            ['name' => 'Data Entry', 'category' => 'Business'],

            // Tools & Languages
            ['name' => 'Microsoft Office', 'category' => 'Tools'],
            ['name' => 'Excel', 'category' => 'Tools'],
            ['name' => 'English', 'category' => 'Language'],
            ['name' => 'Mandarin', 'category' => 'Language'],
        ];

        foreach ($skills as $skill) {
            \App\Models\Skill::firstOrCreate(['name' => $skill['name']], $skill);
        }
    }
}
