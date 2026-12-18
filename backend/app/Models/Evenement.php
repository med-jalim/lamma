<?php

namespace App\Models;

use App\Notifications\EvenementModifie;
use App\Notifications\PlaceLiberee;
use App\Support\Prevenir;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

// Modèle EVENEMENT
class Evenement extends Model
{
    use SoftDeletes; // suppression logique : remplit deleted_at au lieu d'effacer la ligne

    protected $table = 'evenements';

    /*
      Champs que l'organisateur peut remplir.
      statut, jeton_public et organisateur_id n'y sont pas :
      ils sont fixés par le code, jamais par l'utilisateur.
    */
    protected $fillable = [
        'categorie_id', 'titre', 'description', 'date_debut', 'date_fin', 'fuseau',
        'lieu_nom', 'lieu_adresse', 'lien_carte', 'couverture',
        'capacite', 'max_accompagnants', 'visibilite', 'groupe_id', 'devise', 'budget_prevu',
        'relances_actives', 'recurrence',
    ];

    protected function casts(): array
    {
        return [
            // Enregistrées au format standard « 2026-12-20 19:00:00 » pour pouvoir les comparer.
            // EvenementResource les renvoie à React au format « 2026-12-20T19:00 ».
            'date_debut' => 'datetime',
            'date_fin' => 'datetime',
            'capacite' => 'integer',
            'max_accompagnants' => 'integer',
            'budget_prevu' => 'decimal:2',
            'relances_actives' => 'boolean',
        ];
    }

    public function organisateur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'organisateur_id');
    }

    public function categorie(): BelongsTo
    {
        return $this->belongsTo(Categorie::class);
    }

    // Les commentaires de l'événement et de ses photos (COMMENTER_EVT, COM)
    public function commentaires(): HasMany
    {
        return $this->hasMany(Commentaire::class);
    }

    // Les photos et vidéos de l'album (PUBLIER, MED)
    public function medias(): HasMany
    {
        return $this->hasMany(Media::class);
    }

    // Les sondages de l'événement (LANCER, SON)
    public function sondages(): HasMany
    {
        return $this->hasMany(Sondage::class);
    }

    // Les dépenses de l'événement (ENGAGER, BUD-02)
    public function depenses(): HasMany
    {
        return $this->hasMany(Depense::class);
    }

    // Les remboursements déclarés (REGLER, BUD-04)
    public function remboursements(): HasMany
    {
        return $this->hasMany(Remboursement::class);
    }

    /*
      Les participants confirmés : l'organisateur, les co-organisateurs
      et les invités qui ont confirmé leur venue et qui ont un compte Lamma.
      Ce sont eux qui partagent le budget (règle C3) et qui ajoutent des photos à l'album.
    */
    public function participantsConfirmes(): Collection
    {
        $emailsConfirmes = $this->invitations()->where('statut', 'confirmee')->pluck('email');

        return Utilisateur::where('id', $this->organisateur_id)
            ->orWhereIn('id', $this->coOrganisateurs()->pluck('utilisateurs.id'))
            ->orWhereIn('email', $emailsConfirmes)
            ->orderBy('prenom')
            ->get();
    }

    public function estParticipantConfirme(Utilisateur $utilisateur): bool
    {
        return $this->participantsConfirmes()->contains('id', $utilisateur->id);
    }

    // EVT-02 : le groupe à qui l'événement est réservé (vide s'il est privé ou sur lien)
    public function groupeReserve(): BelongsTo
    {
        return $this->belongsTo(Groupe::class, 'groupe_id');
    }

    // Les groupes invités à l'événement (INVITER_GROUPE, GRP-03)
    public function groupes(): BelongsToMany
    {
        return $this->belongsToMany(Groupe::class, 'evenement_groupe')->withTimestamps();
    }

    public function coOrganisateurs(): BelongsToMany
    {
        return $this->belongsToMany(Utilisateur::class, 'co_organisateurs')->withTimestamps();
    }

    public function invitations(): HasMany
    {
        return $this->hasMany(Invitation::class);
    }

    public function taches(): HasMany
    {
        return $this->hasMany(Tache::class);
    }

    /*
      « Scope » : les événements qui concernent un utilisateur
      (il les organise, les co-organise, il y est invité, ou ils sont réservés à un de ses groupes).
      S'utilise comme ceci : Evenement::de($utilisateur)->get()
    */
    public function scopeDe(Builder $requete, Utilisateur $utilisateur): void
    {
        $requete->where(function ($q) use ($utilisateur) {
            $q->where('organisateur_id', $utilisateur->id)
                ->orWhereHas('coOrganisateurs', fn ($co) => $co->where('utilisateur_id', $utilisateur->id))
                ->orWhereHas('invitations', fn ($inv) => $inv->where('email', $utilisateur->email))
                // EVT-02 : réservé à un groupe dont il est membre (un brouillon reste caché)
                ->orWhere(fn ($reserve) => $reserve->where('visibilite', 'groupe')
                    ->where('statut', '!=', 'brouillon')
                    ->whereHas('groupeReserve.membres', fn ($membre) => $membre->where('utilisateurs.id', $utilisateur->id)));
        });
    }

    // Vrai si l'utilisateur est l'organisateur ou un co-organisateur
    public function estOrganisePar(Utilisateur $utilisateur): bool
    {
        if ($this->organisateur_id === $utilisateur->id) {
            return true;
        }

        return $this->coOrganisateurs()->where('utilisateur_id', $utilisateur->id)->exists();
    }

    // Vrai si l'utilisateur est l'organisateur principal (celui qui a créé l'événement)
    public function estCreePar(Utilisateur $utilisateur): bool
    {
        return $this->organisateur_id === $utilisateur->id;
    }

    // Vrai si l'utilisateur a reçu une invitation à cet événement
    public function aInvite(Utilisateur $utilisateur): bool
    {
        return $this->invitations()
            ->where(fn ($requete) => $requete->where('utilisateur_id', $utilisateur->id)->orWhere('email', $utilisateur->email))
            ->exists();
    }

    // EVT-02 : vrai si l'événement est réservé à un groupe dont l'utilisateur est membre (un brouillon reste caché)
    public function estOuvertAuGroupeDe(Utilisateur $utilisateur): bool
    {
        return $this->visibilite === 'groupe'
            && $this->statut !== 'brouillon'
            && $this->groupeReserve !== null
            && $this->groupeReserve->aPourMembre($utilisateur);
    }

    // Crée l'invitation d'une adresse, avec son lien personnel secret
    public function creerInvitation(string $email): Invitation
    {
        $invitation = new Invitation;
        $invitation->evenement_id = $this->id;
        $invitation->email = $email;
        $invitation->utilisateur_id = Utilisateur::where('email', $email)->value('id'); // vide sans compte
        $invitation->jeton = Str::random(64);
        $invitation->date_envoi = now();
        $invitation->save();

        return $invitation;
    }

    // EVT-02 : les membres du groupe voient le nouvel événement dans leurs notifications (pas d'e-mail)
    public function prevenirGroupe(): void
    {
        if ($this->groupeReserve === null) {
            return;
        }

        foreach ($this->groupeReserve->membres as $membre) {
            // Les organisateurs et les personnes déjà invitées sont au courant
            if (! $this->estOrganisePar($membre) && ! $this->aInvite($membre)) {
                Prevenir::personne($membre, 'invitation',
                    $this->organisateur->prenom.' propose « '.$this->titre.' » au groupe « '.$this->groupeReserve->nom.' ».', $this);
            }
        }
    }

    /*
      Opération O4 : un événement ne peut être publié que s'il a un titre, des dates et un lieu.
      Renvoie la liste des informations manquantes (vide = l'événement est complet).
    */
    public function informationsManquantes(): array
    {
        $manquantes = [];
        if (! $this->date_debut) {
            $manquantes[] = 'la date de début';
        }
        if (! $this->date_fin) {
            $manquantes[] = 'la date de fin';
        }
        if (! $this->lieu_nom) {
            $manquantes[] = 'le lieu';
        }

        return $manquantes;
    }

    // Les invités à prévenir d'un changement : tous, sauf ceux qui ont refusé
    public function invitationsAPrevenir(): Collection
    {
        return $this->invitations()->where('statut', '!=', 'declinee')->get();
    }

    // EVT-04 : à appeler après save(). Si la date ou le lieu vient de changer, chaque invité est prévenu.
    public function prevenirSiDateOuLieuChange(): void
    {
        $changementImportant = $this->wasChanged(['date_debut', 'date_fin', 'lieu_nom', 'lieu_adresse']);
        if (! $changementImportant || $this->statut === 'brouillon') {
            return;
        }

        foreach ($this->invitationsAPrevenir() as $invitation) {
            Prevenir::personne($invitation->email, 'modification', '« '.$this->titre.' » change de date ou de lieu : vérifiez les nouvelles informations.',
                $this, new EvenementModifie($this, $invitation));
        }
    }

    // Date lisible en français pour les e-mails, par exemple « samedi 20 décembre 2026 à 19h30 »
    public function dateEnClair(): string
    {
        if ($this->date_debut === null) {
            return 'Date à définir';
        }

        return $this->date_debut->locale('fr')->translatedFormat('l j F Y \à H\hi');
    }

    // Statuts dans lesquels l'événement peut encore être modifié
    public function estModifiable(): bool
    {
        return in_array($this->statut, ['brouillon', 'publie', 'en_cours']);
    }

    /*
      Nombre de places occupées : les confirmés plus leurs accompagnants.
      Cette valeur n'est pas stockée, elle se calcule (choix du MCD).
    */
    public function placesOccupees(): int
    {
        $confirmees = $this->invitations()->where('statut', 'confirmee');

        return $confirmees->count() + (int) $confirmees->sum('nb_accompagnants');
    }

    // On ne peut inviter et répondre que si l'événement est publié ou en cours
    public function accepteDesReponses(): bool
    {
        return in_array($this->statut, ['publie', 'en_cours']);
    }

    /*
      INV-07 : y a-t-il assez de places pour cette invitation (l'invité + ses accompagnants) ?
      On ne compte pas les places que l'invitation occupe déjà, sinon elle se compterait deux fois.
    */
    public function aDeLaPlacePour(Invitation $invitation): bool
    {
        if ($this->capacite === null) {
            return true; // pas de limite
        }

        $autresConfirmees = $this->invitations()->where('statut', 'confirmee')->where('id', '!=', $invitation->id);
        $placesPrises = $autresConfirmees->count() + (int) $autresConfirmees->sum('nb_accompagnants');

        return $placesPrises + $invitation->places() <= $this->capacite;
    }

    /*
      INV-07 : quand une place se libère, on fait entrer la liste d'attente,
      dans l'ordre d'arrivée (le premier qui a répondu passe en premier).
      Chaque personne qui entre reçoit un e-mail.
    */
    public function promouvoirListeAttente(): void
    {
        $enAttente = $this->invitations()->where('statut', 'liste_attente')->orderBy('date_reponse')->get();

        foreach ($enAttente as $invitation) {
            if (! $this->aDeLaPlacePour($invitation)) {
                break; // on respecte l'ordre : personne ne passe devant le premier de la file
            }
            $invitation->statut = 'confirmee';
            $invitation->save();

            Prevenir::personne($invitation->email, 'place_liberee', 'Une place s\'est libérée : votre venue à « '.$this->titre.' » est confirmée.',
                $this, new PlaceLiberee($this, $invitation));
        }
    }

    /*
      Les personnes à qui on peut confier une tâche (TAC-01) : les organisateurs
      et les invités qui ont un compte Lamma et n'ont pas refusé.
    */
    public function participants(): Collection
    {
        $emailsInvites = $this->invitations()->where('statut', '!=', 'declinee')->pluck('email');
        $idsOrganisateurs = $this->coOrganisateurs()->pluck('utilisateurs.id')->push($this->organisateur_id);

        return Utilisateur::whereIn('id', $idsOrganisateurs)
            ->orWhereIn('email', $emailsInvites)
            ->orderBy('prenom')
            ->get(['id', 'prenom', 'nom', 'photo']);
    }

    // INV-08 : nombre d'invitations par réponse
    public function compteurs(): array
    {
        // Une seule requête : « statut => nombre », par exemple ['confirmee' => 4, 'declinee' => 1]
        $nombres = $this->invitations()
            ->selectRaw('statut, count(*) as nombre')
            ->groupBy('statut')
            ->pluck('nombre', 'statut');

        return [
            'confirmee' => (int) ($nombres['confirmee'] ?? 0),
            'peut_etre' => (int) ($nombres['peut_etre'] ?? 0),
            'declinee' => (int) ($nombres['declinee'] ?? 0),
            'sans_reponse' => (int) ($nombres['sans_reponse'] ?? 0),
            'liste_attente' => (int) ($nombres['liste_attente'] ?? 0),
        ];
    }
}
