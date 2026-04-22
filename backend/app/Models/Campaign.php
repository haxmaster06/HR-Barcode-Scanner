<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Campaign extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'token',
        'department',
        'location',
        'target_salary',
        'seniority',
        'description',
        'required_skills',
        'status',
        'priority',
        'launched_at',
        'closed_at',
        'barcode_expiry_type',
        'expires_at',
        'min_education_id',
        'is_scoring_enabled',
    ];

    /**
     * Get the priority as a string for the frontend.
     */
    public function getPriorityAttribute($value)
    {
        $map = [1 => 'low', 2 => 'medium', 3 => 'high'];
        return $map[$value] ?? 'medium';
    }

    /**
     * Set the priority safely to an integer for the database.
     */
    public function setPriorityAttribute($value)
    {
        if (!is_numeric($value)) {
            $map = ['low' => 1, 'medium' => 2, 'high' => 3];
            $this->attributes['priority'] = $map[strtolower($value)] ?? 2;
        } else {
            $this->attributes['priority'] = $value;
        }
    }

    protected $casts = [
        'required_skills' => 'array',
        'launched_at' => 'datetime',
        'closed_at' => 'datetime',
        'expires_at' => 'datetime',
        'is_scoring_enabled' => 'boolean',
    ];

    public function questions()
    {
        return $this->hasMany(Question::class)->orderBy('step')->orderBy('sort_order');
    }

    public function applicants()
    {
        return $this->hasMany(Applicant::class);
    }

    public function minEducation()
    {
        return $this->belongsTo(EducationLevel::class, 'min_education_id');
    }
}
