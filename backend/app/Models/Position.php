<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Position extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'department', 'is_active'];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    /**
     * Campaigns that use this position.
     */
    public function campaigns()
    {
        return $this->hasMany(Campaign::class);
    }
}
