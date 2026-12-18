<?php

namespace App\Http\Requests\Sondages;

use Illuminate\Foundation\Http\FormRequest;

// SON-01 et SON-02 : contrôle d'un nouveau sondage (de 2 à 10 options différentes)
class SondageRequest extends FormRequest
{
    public function rules(): array
    {
        // Pour un sondage de date, chaque option est une date à venir ; sinon, un texte court
        $regleOption = $this->type === 'date'
            ? ['required', 'date_format:Y-m-d\TH:i', 'after:now']
            : ['required', 'string', 'max:120'];

        return [
            'question' => ['required', 'string', 'max:200'],
            'type' => ['required', 'in:date,lieu,menu,activite'],
            'choix_multiple' => ['required', 'boolean'],
            'date_cloture' => ['nullable', 'date_format:Y-m-d\TH:i', 'after:now'],
            'options' => ['required', 'array', 'min:2', 'max:10'],
            'options.*' => [...$regleOption, 'distinct:ignore_case'],
        ];
    }

    public function messages(): array
    {
        return [
            'question.required' => 'Écrivez votre question.',
            'date_cloture.after' => 'La clôture doit être dans le futur.',
            'options.required' => 'Proposez au moins 2 options.',
            'options.min' => 'Proposez au moins 2 options.',
            'options.max' => 'Un sondage a 10 options au plus.',
            'options.*.distinct' => 'Cette option est déjà proposée.',
            'options.*.after' => 'Cette date est déjà passée.',
            'options.*.max' => 'Une option fait 120 caractères au plus.',
        ];
    }

    // Les lignes laissées vides dans le formulaire sont ignorées
    protected function prepareForValidation(): void
    {
        if (is_array($this->options)) {
            $this->merge(['options' => array_values(array_filter($this->options))]);
        }
    }
}
