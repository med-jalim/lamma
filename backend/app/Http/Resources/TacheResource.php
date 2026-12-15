<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// Forme du JSON renvoyé pour une tâche
class TacheResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'titre' => $this->titre,
            'description' => $this->description,
            'echeance' => $this->echeance?->format('Y-m-d\TH:i'),
            'priorite' => $this->priorite,
            'statut' => $this->statut,
            'responsable' => $this->responsable ? [
                'id' => $this->responsable->id,
                'prenom' => $this->responsable->prenom,
                'nom' => $this->responsable->nom,
            ] : null,
            // Pour l'affichage : « c'est ma tâche »
            'est_a_moi' => $this->responsable_id === $request->user()->id,
        ];
    }
}
