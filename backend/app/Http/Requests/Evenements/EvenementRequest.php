<?php

namespace App\Http\Requests\Evenements;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/*
  Contrôle du formulaire d'événement (EVT-01 et EVT-02), utilisé pour la création et la modification.
  Les dates et le lieu sont facultatifs ici : un brouillon peut être incomplet.
  Ils deviennent obligatoires au moment de la publication (opération O4).
*/
class EvenementRequest extends FormRequest
{
    // Le groupe n'a de sens que si l'événement est « réservé à un groupe » : sinon on l'efface
    protected function prepareForValidation(): void
    {
        if ($this->visibilite !== 'groupe') {
            $this->merge(['groupe_id' => null]);
        }
    }

    public function rules(): array
    {
        // EVT-02 : seulement un de mes groupes, ou celui déjà choisi (un co-organisateur n'en est pas forcément membre)
        $groupesPermis = $this->user()->groupes()->pluck('groupes.id')->push($this->route('evenement')?->groupe_id)->filter();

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
            'visibilite' => ['required', 'in:prive,lien,groupe'],
            'groupe_id' => ['nullable', 'required_if:visibilite,groupe', 'integer', Rule::in($groupesPermis)],
            'relances_actives' => ['boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'groupe_id.required_if' => 'Choisissez le groupe qui verra l\'événement.',
            'groupe_id.in' => 'Choisissez un groupe dont vous faites partie.',
        ];
    }
}
