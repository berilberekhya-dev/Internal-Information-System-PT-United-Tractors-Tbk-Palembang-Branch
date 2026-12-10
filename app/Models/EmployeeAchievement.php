<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeAchievement extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return ['published' => 'boolean', 'published_at' => 'datetime', 'achieved_on' => 'date:Y-m-d', 'expires_on' => 'date:Y-m-d'];
    }

    public function employee()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function attachments()
    {
        return $this->hasMany(Attachment::class, 'owner_id')->where('owner_type', 'showcase');
    }

    public function scopeForDisplay($query)
    {
        return $query->with(['employee:id,name,department,role_code', 'attachments:id,owner_id,owner_type,original_name,mime,size,phase,created_at']);
    }

    public function toArray(): array
    {
        $data = parent::toArray();
        if ($this->relationLoaded('employee') && $this->employee) {
            $data['employee']['role_name'] = $this->employee->role_name;
        }

        return $data;
    }
}
