<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

/*
  Formulaire qui ne contient qu'une adresse e-mail.
  Utilisé par « Mot de passe oublié » (AUT-04) et « Renvoyer le lien de vérification » (AUT-02).
*/
class EmailRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'email' => ['required', 'email'],
        ];
    }
}
