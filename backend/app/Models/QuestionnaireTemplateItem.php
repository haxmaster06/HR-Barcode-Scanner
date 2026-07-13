<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class QuestionnaireTemplateItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'template_id',
        'parent_item_id',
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
        'options'       => 'json',
        'logic_rules'   => 'json',
        'scoring_rules' => 'json',
        'is_scored'     => 'boolean',
    ];

    /**
     * The template this item belongs to.
     */
    public function template()
    {
        return $this->belongsTo(QuestionnaireTemplate::class, 'template_id');
    }

    /**
     * Parent item (for branching logic).
     */
    public function parent()
    {
        return $this->belongsTo(QuestionnaireTemplateItem::class, 'parent_item_id');
    }

    /**
     * Child items (branches).
     */
    public function children()
    {
        return $this->hasMany(QuestionnaireTemplateItem::class, 'parent_item_id');
    }
}
