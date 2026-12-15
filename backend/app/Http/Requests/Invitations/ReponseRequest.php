<?php

namespace App\Http\Requests\Invitations;

use Illuminate\Foundation\Http\FormRequest;

// INV-02 à INV-05 : la réponse d'un invité (le maximum d'accompagnants est vérifié dans le contrôleur)
class ReponseRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'reponse' => ['required', 'in:confirmee,peut_etre,declinee'],
            'nb_accompagnants' => ['nullable', 'integer', 'min:0'],
            'regime' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'reponse.required' => 'Choisissez une réponse.',
            'reponse.in' => 'Choisissez une réponse.',
        ];
    }
}
