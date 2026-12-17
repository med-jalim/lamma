<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/*
  Modèle TYPE_NOTIFICATION : la liste fixe des sortes de notifications (remplie par la migration).
  On le retrouve par son code : TypeNotification::where('code', 'mention')->first().
*/
class TypeNotification extends Model
{
    protected $table = 'types_notification';

    public $timestamps = false;

    protected function casts(): array
    {
        return ['essentiel' => 'boolean', 'avec_email' => 'boolean'];
    }
}
