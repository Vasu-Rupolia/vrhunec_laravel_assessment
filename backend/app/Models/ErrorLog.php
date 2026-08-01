<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ErrorLog extends Model
{
    protected $fillable = [
        'import_record_id',
        'message',
        'context'
    ];

    protected $casts = [
        'context' => 'array',
    ];

    public function importRecord()
    {
        return $this->belongsTo(ImportRecord::class);
    }
}