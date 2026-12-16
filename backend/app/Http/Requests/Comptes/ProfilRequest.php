<?php

namespace App\Http\Requests\Comptes;

use Illuminate\Foundation\Http\FormRequest;

/*
  Validation du formulaire de profil (AUT-05).
  La photo a sa propre requête (PhotoRequest), car elle est envoyée à part.
*/
class ProfilRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'nom' => ['required', 'string', 'max:60'],
            'prenom' => ['required', 'string', 'max:60'],
            'bio' => ['nullable', 'string', 'max:300'],
            // Chiffres, espaces, +, tirets et points : « +212 6 12 34 56 78 » ou « 06.12.34.56.78 »
            'telephone' => ['nullable', 'string', 'max:20', 'regex:/^\+?[0-9 .\-]{6,20}$/'],
            // « timezone » : Laravel vérifie que c'est un vrai fuseau horaire (ex. Africa/Casablanca)
            'fuseau' => ['required', 'timezone'],
            'langue' => ['required', 'in:fr,ar,en'],
        ];
    }

    public function messages(): array
    {
        return [
            'telephone.regex' => 'Ce numéro de téléphone n\'est pas valide.',
            'bio.max' => 'La biographie fait au plus 300 caractères.',
        ];
    }
}
