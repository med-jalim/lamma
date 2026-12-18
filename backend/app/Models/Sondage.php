<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Collection;

// Modèle SONDAGE (SON) : une question posée aux participants d'un événement
class Sondage extends Model
{
    protected $table = 'sondages';

    protected $fillable = ['question', 'type', 'choix_multiple', 'date_cloture'];

    protected function casts(): array
    {
        return [
            'choix_multiple' => 'boolean',
            'date_cloture' => 'datetime',
        ];
    }

    public function evenement(): BelongsTo
    {
        return $this->belongsTo(Evenement::class);
    }

    public function createur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'createur_id');
    }

    public function options(): HasMany
    {
        return $this->hasMany(OptionSondage::class)->orderBy('id');
    }

    /*
      SON-03 : un sondage est clos si l'organisateur l'a clôturé, ou si sa date de clôture est passée.
      On compare la date à chaque fois : pas besoin d'une tâche planifiée, et un vote en retard est toujours refusé.
    */
    public function estOuvert(): bool
    {
        $datePassee = $this->date_cloture !== null && $this->date_cloture->isPast();

        return $this->statut === 'ouvert' && ! $datePassee;
    }

    // Les options qui ont le plus de votes : une seule, plusieurs (égalité), ou aucune si personne n'a voté
    public function optionsGagnantes(): Collection
    {
        $maximum = $this->options->max(fn ($option) => $option->votants->count());

        return $maximum > 0
            ? $this->options->filter(fn ($option) => $option->votants->count() === $maximum)
            : collect();
    }
}
