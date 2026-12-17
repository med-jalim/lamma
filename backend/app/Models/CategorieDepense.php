<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// Modèle CATEGORIE_DEPENSE : Courses, Boissons, Décoration...
class CategorieDepense extends Model
{
    protected $table = 'categories_depense';

    public $timestamps = false;

    protected $fillable = ['libelle', 'icone'];
}
