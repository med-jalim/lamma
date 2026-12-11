<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

/*
  Validation du formulaire d'inscription (AUT-01).
  Si une règle n'est pas respectée, Laravel renvoie automatiquement
  une erreur 422 avec le message de chaque champ.
*/
class InscriptionRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'nom' => ['required', 'string', 'max:60'],
            'prenom' => ['required', 'string', 'max:60'],
            'email' => ['required', 'email', 'max:255', 'unique:utilisateurs,email'],

            // 8 caractères au minimum, dont une majuscule et un chiffre.
            // « confirmed » : le champ password_confirmation doit être identique.
            'password' => ['required', 'string', 'min:8', 'regex:/[A-Z]/', 'regex:/[0-9]/', 'confirmed'],
        ];
    }

    public function messages(): array
    {
        return [
            'password.regex' => 'Le mot de passe doit contenir au moins une majuscule et un chiffre.',
        ];
    }
}
