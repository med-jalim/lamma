<?php

namespace App\Http\Requests\Invitations;

use Illuminate\Foundation\Http\FormRequest;

/*
  INV-01 : liste d'adresses e-mail à inviter.
  React envoie un tableau, par exemple { "emails": ["sara@exemple.ma", "omar@exemple.ma"] }.
*/
class InvitationRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'emails' => ['required', 'array', 'min:1', 'max:200'],
            'emails.*' => ['required', 'email', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'emails.required' => 'Ajoutez au moins une adresse e-mail.',
            'emails.max' => 'Au plus 200 adresses à la fois.',
            'emails.*.email' => 'Cette adresse n\'est pas valide : :input',
        ];
    }
}
