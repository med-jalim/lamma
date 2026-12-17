<?php

namespace App\Http\Requests\Budget;

use Illuminate\Foundation\Http\FormRequest;

/*
  BUD-02 : une dépense. Le formulaire est envoyé en FormData (il peut contenir le ticket).
  « concernes » : les personnes qui partagent la dépense, par exemple [3, 7, 12].
*/
class DepenseRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'libelle' => ['required', 'string', 'max:120'],
            'montant' => ['required', 'numeric', 'min:0.01', 'max:999999.99', 'decimal:0,2'],
            'categorie_depense_id' => ['required', 'integer', 'exists:categories_depense,id'],
            'date_depense' => ['required', 'date_format:Y-m-d'],
            'payeur_id' => ['required', 'integer'],
            'concernes' => ['required', 'array', 'min:1'],
            'concernes.*' => ['integer'],
            // Le ticket : une photo ou un PDF de 5 Mo au plus
            'justificatif' => ['nullable', 'file', 'mimes:jpeg,png,webp,pdf', 'max:5120'],
            'retirer_justificatif' => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'libelle.required' => 'Dites ce qui a été acheté.',
            'montant.required' => 'Indiquez le montant.',
            'montant.numeric' => 'Le montant doit être un nombre, par exemple 150 ou 49,90.',
            'montant.min' => 'Le montant doit être supérieur à 0.',
            'montant.decimal' => 'Deux chiffres après la virgule au plus.',
            'date_depense.required' => 'Choisissez la date de l\'achat.',
            'concernes.required' => 'Choisissez au moins une personne concernée.',
            'concernes.min' => 'Choisissez au moins une personne concernée.',
            'justificatif.mimes' => 'Le ticket doit être une photo (JPEG, PNG, WebP) ou un PDF.',
            'justificatif.max' => 'Le ticket est trop lourd (5 Mo au plus).',
        ];
    }

    // « 49,90 » (virgule française) devient « 49.90 » avant la validation
    protected function prepareForValidation(): void
    {
        if (is_string($this->montant)) {
            $this->merge(['montant' => str_replace([',', ' '], ['.', ''], $this->montant)]);
        }
    }
}
