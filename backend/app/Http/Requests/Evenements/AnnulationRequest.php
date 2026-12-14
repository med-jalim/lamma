<?php

namespace App\Http\Requests\Evenements;

use Illuminate\Foundation\Http\FormRequest;

// Annulation d'un événement (EVT-05) : le motif est obligatoire, il sera envoyé aux invités
class AnnulationRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'motif' => ['required', 'string', 'min:5', 'max:500'],
        ];
    }
}
