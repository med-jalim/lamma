<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/*
  Modèle NOTIFICATION (NOT-01) : une ligne du centre de notifications d'une personne.
  Elle est créée par App\Support\Prevenir, jamais directement par un contrôleur.
  (À ne pas confondre avec les classes de app/Notifications, qui construisent les e-mails.)
*/
class Notification extends Model
{
    protected $table = 'notifications';

    const UPDATED_AT = null; // seulement une date de création

    protected $fillable = ['contenu'];

    protected function casts(): array
    {
        return ['lue' => 'boolean'];
    }

    public function type(): BelongsTo
    {
        return $this->belongsTo(TypeNotification::class, 'type_notification_id');
    }

    public function evenement(): BelongsTo
    {
        return $this->belongsTo(Evenement::class);
    }
}
