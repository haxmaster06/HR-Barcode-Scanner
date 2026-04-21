<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Question extends Model
{
    use HasFactory;

    protected $fillable = [
        'campaign_id',
        'parent_id',
        'question',
        'type',
        'options',
        'logic_rules',
        'is_scored',
        'media_path',
        'layout_type',
        'weight',
        'scoring_rules',
        'sort_order',
        'step',
    ];

    protected $casts = [
        'options' => 'json',
        'logic_rules' => 'json',
        'scoring_rules' => 'json',
        'is_scored' => 'boolean',
    ];

    public function campaign()
    {
        return $this->belongsTo(Campaign::class);
    }

    public function answers()
    {
        return $this->hasMany(Answer::class);
    }
}
