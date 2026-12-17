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
        Storage::fake('r2');
    }
}
