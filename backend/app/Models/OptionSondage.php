<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Carbon;

// Modèle OPTION_SONDAGE : une réponse possible à un sondage
class OptionSondage extends Model
{
    protected $table = 'options_sondage';

    public $timestamps = false;

    protected $fillable = ['libelle'];

    public function sondage(): BelongsTo
    {
        return $this->belongsTo(Sondage::class);
    }

    // Les personnes qui ont choisi cette option (VOTER)
    public function votants(): BelongsToMany
    {
        return $this->belongsToMany(Utilisateur::class, 'votes', 'option_id', 'utilisateur_id');
    }

    /*
      SON-03 : reporter cette option sur l'événement (sans l'enregistrer).
      - date     : la nouvelle date de début ; la date de fin est décalée d'autant, la durée ne change pas
      - lieu     : le nouveau lieu ; l'ancienne adresse et l'ancien lien de carte sont effacés
      - menu, activité : une ligne ajoutée à la description, par exemple « Menu : Couscous »
    */
    public function appliquerA(Evenement $evenement): void
    {
        if ($this->sondage->type === 'date') {
            $nouveauDebut = Carbon::parse($this->libelle);
            if ($evenement->date_debut && $evenement->date_fin) {
                $duree = $evenement->date_debut->diffInMinutes($evenement->date_fin);
                $evenement->date_fin = $nouveauDebut->copy()->addMinutes($duree);
            }
            $evenement->date_debut = $nouveauDebut;

            return;
        }

        if ($this->sondage->type === 'lieu') {
            $evenement->fill(['lieu_nom' => $this->libelle, 'lieu_adresse' => null, 'lien_carte' => null]);

            return;
        }

        $evenement->description = trim($evenement->description."\n".$this->ligneDescription());
    }

    // Vrai si l'événement correspond déjà à cette option
    public function estAppliqueeA(Evenement $evenement): bool
    {
        return match ($this->sondage->type) {
            'date' => $evenement->date_debut?->format('Y-m-d\TH:i') === $this->libelle,
            'lieu' => $evenement->lieu_nom === $this->libelle,
            default => in_array($this->ligneDescription(), preg_split('/\R/', $evenement->description ?? '')),
        };
    }

    private function ligneDescription(): string
    {
        $titre = $this->sondage->type === 'menu' ? 'Menu' : 'Activité';

        return $titre.' : '.$this->libelle;
    }
}
