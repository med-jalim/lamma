<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

// Validation du formulaire de connexion (AUT-03)
class ConnexionRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'se_souvenir' => ['boolean'], // option « Se souvenir de moi »
        ];
    }
}
