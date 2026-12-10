<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NotificationDelivery extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return ['attempted_at' => 'datetime', 'accepted_at' => 'datetime'];
    }

    public function outbox()
    {
        return $this->belongsTo(NotificationOutbox::class, 'notification_outbox_id');
    }
}
