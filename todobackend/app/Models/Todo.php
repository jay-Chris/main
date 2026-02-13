<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Todo extends Model
{
    protected $fillable = [
        'user_id',
        'title',
        'description',
        'completed',
        'priority',
        'due_date',
        'labels',
        'subtasks',
    ];

    protected $casts = [
        'completed' => 'boolean',
        'labels' => 'array',
        'subtasks' => 'array',
        'due_date' => 'date',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
