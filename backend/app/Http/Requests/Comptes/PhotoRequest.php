<?php

namespace App\Http\Requests\Comptes;

use Illuminate\Foundation\Http\FormRequest;

/*
  Validation de la photo de profil (AUT-05).
  « image » + « mimes » : seulement une vraie image JPEG, PNG ou WebP.
  « max:1024 » : 1 Mo au plus (le navigateur l'a déjà réduite, elle fait bien moins).
*/
class PhotoRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'photo' => ['required', 'image', 'mimes:jpeg,png,webp', 'max:1024'],
        ];
    }

    public function messages(): array
    {
        return [
            'photo.image' => 'Choisissez une image (JPEG, PNG ou WebP).',
            'photo.mimes' => 'Choisissez une image (JPEG, PNG ou WebP).',
            'photo.max' => 'L\'image est trop lourde (1 Mo au plus).',
        ];
    }
}
