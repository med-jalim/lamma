<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// ADM-03 : un e-mail parti (seulement son sujet et sa date). Rempli par App\Listeners\CompterEmail.
class EmailEnvoye extends Model
{
    protected $table = 'emails_envoyes';

    const UPDATED_AT = null;

    protected $fillable = ['sujet'];
}
