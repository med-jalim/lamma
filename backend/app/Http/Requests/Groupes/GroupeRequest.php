<?php

namespace App\Http\Requests\Groupes;

use Illuminate\Foundation\Http\FormRequest;

/*
  GRP-01 : le nom, la description et l'image d'un groupe.
  L'image est facultative ; le navigateur l'a déjà réduite avant l'envoi.
*/
class GroupeRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'nom' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:500'],
            'image' => ['nullable', 'image', 'mimes:jpeg,png,webp', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'nom.required' => 'Donnez un nom au groupe.',
            'nom.max' => 'Le nom fait au plus 80 caractères.',
            'description.max' => 'La description fait au plus 500 caractères.',
            'image.image' => 'Choisissez une image (JPEG, PNG ou WebP).',
            'image.mimes' => 'Choisissez une image (JPEG, PNG ou WebP).',
            'image.max' => 'L\'image est trop lourde (2 Mo au plus).',
        ];
    }
}
