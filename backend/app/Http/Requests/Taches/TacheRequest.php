<?php

namespace App\Http\Requests\Taches;

use Illuminate\Foundation\Http\FormRequest;

// TAC-01 : les champs d'une tâche (le responsable est vérifié dans le contrôleur)
class TacheRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'titre' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:2000'],
            'echeance' => ['nullable', 'date'],
            'priorite' => ['required', 'in:basse,normale,haute'],
            'responsable_id' => ['nullable', 'integer'],
        ];
    }

    public function messages(): array
    {
        return [
            'titre.required' => 'Donnez un titre à la tâche.',
            'titre.max' => 'Le titre est trop long (120 caractères au plus).',
            'echeance.date' => 'Cette date n\'est pas valide.',
        ];
    }
}
