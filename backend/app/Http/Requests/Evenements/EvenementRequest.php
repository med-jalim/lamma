<?php

namespace App\Http\Requests\Evenements;

use Illuminate\Foundation\Http\FormRequest;

/*
  Contrôle du formulaire d'événement (EVT-01 et EVT-02), utilisé pour la création et la modification.
  Les dates et le lieu sont facultatifs ici : un brouillon peut être incomplet.
  Ils deviennent obligatoires au moment de la publication (opération O4).
*/
class EvenementRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'categorie_id' => ['required', 'integer', 'exists:categories,id'],
            'titre' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:2000'],
            'date_debut' => ['nullable', 'date'],
            'date_fin' => ['nullable', 'date', 'after:date_debut'],
            'fuseau' => ['nullable', 'timezone'],
            'lieu_nom' => ['nullable', 'string', 'max:120'],
            'lieu_adresse' => ['nullable', 'string', 'max:255'],
            'lien_carte' => ['nullable', 'url', 'max:255'],
            'capacite' => ['nullable', 'integer', 'min:1', 'max:10000'], // vide = pas de limite
            'max_accompagnants' => ['required', 'integer', 'min:0', 'max:10'],
            // « groupe » arrivera avec les groupes de proches (vague 2)
            'visibilite' => ['required', 'in:prive,lien'],
            'relances_actives' => ['boolean'],
        ];
    }
}
