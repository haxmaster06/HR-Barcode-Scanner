<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MessageTemplate extends Model
{
    use HasFactory;

    /**
     * Status pelamar yang boleh punya template pesan.
     */
    public const STATUSES = ['interviewing', 'qualified', 'rejected'];

    protected $fillable = [
        'name',
        'status',
        'body',
        'default_time',
        'is_default',
        'created_by',
    ];

    protected $casts = [
        'is_default' => 'boolean',
    ];

    /**
     * Get the user who created this template.
     */
    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
