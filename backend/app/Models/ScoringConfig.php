<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ScoringConfig extends Model
{
    protected $fillable = ['key', 'value', 'group'];

    /**
     * Get a config value by key with caching.
     */
    public static function get(string $key, $default = null)
    {
        return \Cache::remember("scoring_config_{$key}", 3600, function () use ($key, $default) {
            $config = self::where('key', $key)->first();
            return $config ? $config->value : $default;
        });
    }

    /**
     * Set a config value and clear cache.
     */
    public static function set(string $key, $value, $group = 'scoring')
    {
        $config = self::updateOrCreate(['key' => $key], ['value' => $value, 'group' => $group]);
        \Cache::forget("scoring_config_{$key}");
        return $config;
    }
}
