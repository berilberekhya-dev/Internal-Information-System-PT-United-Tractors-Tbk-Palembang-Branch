<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FeedbackComment extends Model
{
    protected $guarded = [];

    public function guestApplicant()
    {
        return $this->belongsTo(GuestApplicant::class)->select(['id', 'name']);
    }

    public function author()
    {
        return $this->belongsTo(User::class, 'author_id')->select(['id', 'name', 'role_code', 'department']);
    }

    public function attachments()
    {
        return $this->hasMany(Attachment::class, 'owner_id')->where('owner_type', 'feedback_comment');
    }

    public function report()
    {
        return $this->belongsTo(FeedbackReport::class, 'feedback_report_id');
    }
}
