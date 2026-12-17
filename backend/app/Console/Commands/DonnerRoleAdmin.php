<?php

namespace App\Console\Commands;

use App\Models\Journal;
use App\Models\Utilisateur;
use Illuminate\Console\Command;

/*
  ADM : donner le rôle d'administrateur à un compte existant.
  Volontairement impossible depuis le site : seule une personne qui a accès au serveur peut le faire.
  Exemple : php artisan lamma:admin karim@exemple.ma
*/
class DonnerRoleAdmin extends Command
{
    protected $signature = 'lamma:admin {email}';

    protected $description = 'Donne le rôle d\'administrateur au compte de cette adresse e-mail';

    public function handle(): int
    {
        $utilisateur = Utilisateur::where('email', $this->argument('email'))->where('statut_compte', 'actif')->first();
        if ($utilisateur === null) {
            $this->error('Aucun compte actif avec cette adresse.');

            return self::FAILURE;
        }

        $utilisateur->role = 'admin';
        $utilisateur->save();
        Journal::noter($utilisateur, 'role_admin_donne', 'Rôle d\'administrateur donné depuis le serveur');

        $this->info($utilisateur->prenom.' est maintenant administrateur.');

        return self::SUCCESS;
    }
}
