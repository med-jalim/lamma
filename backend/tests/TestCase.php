<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Storage;

abstract class TestCase extends BaseTestCase
{
    // Avant chaque test : R2 est remplacé par un faux disque local.
    // Un test n'envoie donc jamais de fichier sur le vrai Cloudflare R2.
    protected function setUp(): void
    {
        parent::setUp();
        $disque = Storage::fake('r2');

        // Le faux disque ne sait pas signer d'adresses : on lui en fait fabriquer des fausses
        $disque->buildTemporaryUploadUrlsUsing(fn ($chemin) => ['url' => 'https://r2.test/envoi/'.$chemin, 'headers' => []]);
        $disque->buildTemporaryUrlsUsing(fn ($chemin) => 'https://r2.test/telecharger/'.$chemin);
    }
}
