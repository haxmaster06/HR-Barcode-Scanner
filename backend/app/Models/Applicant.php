<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Applicant extends Model
{
    use HasFactory;

    protected $fillable = [
        'campaign_id',
        'name',
        'email',
        'phone',
        'address',
        'birth_place',
        'birth_date',
        'graduation_major',
        'location',
        'education',
        'experience_years',
        'current_job_title',
        'skills',
        'photo_ktp',
        'photo_self',
        'document_cv',
        'document_ijazah',
        'document_sertifikat',
        'score',
        'status',
        'executive_summary',
        'metadata',
        'submitted_at',
        'education_level_id',
    ];

    protected $casts = [
        'skills' => 'json',
        'metadata' => 'json',
        'document_sertifikat' => 'array',
        'submitted_at' => 'datetime',
        'birth_date' => 'date',
    ];

    public function campaign()
    {
        return $this->belongsTo(Campaign::class);
    }

    public function answers()
    {
        return $this->hasMany(Answer::class);
    }

    public function educationLevel()
    {
        return $this->belongsTo(EducationLevel::class);
    }
}
