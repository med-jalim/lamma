<?php

namespace App\Http\Requests\Budget;

use Illuminate\Foundation\Http\FormRequest;

// BUD-04 : un remboursement (qui rend, à qui, combien, quand)
class RemboursementRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'payeur_id' => ['required', 'integer'],
            'beneficiaire_id' => ['required', 'integer', 'different:payeur_id'],
            'montant' => ['required', 'numeric', 'min:0.01', 'max:999999.99', 'decimal:0,2'],
            'date_remboursement' => ['required', 'date_format:Y-m-d'],
        ];
    }

    public function messages(): array
    {
        return [
            'beneficiaire_id.different' => 'On ne se rembourse pas soi-même.',
            'montant.required' => 'Indiquez le montant.',
            'montant.min' => 'Le montant doit être supérieur à 0.',
            'montant.decimal' => 'Deux chiffres après la virgule au plus.',
            'date_remboursement.required' => 'Choisissez la date du remboursement.',
        ];
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->montant)) {
            $this->merge(['montant' => str_replace([',', ' '], ['.', ''], $this->montant)]);
        }
    }
}
