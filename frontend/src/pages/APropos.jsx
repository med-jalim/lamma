import { Mail } from 'lucide-react'
import Seo from '../components/Seo'
import Logo from '../components/Logo'
import Photo from '../components/public/Photo'
import AppelFinal from '../components/public/AppelFinal'
import { photos } from '../utils/photos'

// L'équipe du projet
const equipe = ['Mohamed Jalim', 'Nihad Elazzaoui', 'Youness Bilali']

// Ce qui guide nos choix
const principes = [
  { titre: 'Simple pour les invités', texte: 'Un invité ne crée pas de compte pour répondre. Un e-mail, un clic, c\'est tout.' },
  { titre: 'Le minimum de données', texte: 'Nous gardons ce qu\'il faut pour organiser vos événements, sans publicité ni revente.' },
  { titre: 'Pensé pour nos lammas', texte: 'Le couscous du vendredi, le ftour, la soirée henné : Lamma part de nos habitudes à nous.' },
]

/*
  Page « À propos » : d'où vient Lamma, qui l'a fait, comment nous écrire,
  et les crédits des photos du site (section #photos).
*/
function APropos() {
  const donneesStructurees = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Lamma',
    url: 'https://uselamma.com',
    logo: 'https://uselamma.com/og-image.png',
    email: 'info@uselamma.com',
  }

  return (
    <>
      <Seo
        titre="À propos"
        description="Lamma est né d'une idée simple : organiser les repas de famille et les sorties entre amis sans se perdre dans les messages. Un projet étudiant de l'EMSI."
        chemin="/a-propos"
      />
      <script type="application/ld+json">{JSON.stringify(donneesStructurees)}</script>

      <section className="mx-auto grid max-w-7xl items-end gap-12 px-4 pt-10 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:pt-16">
        <div>
          <p lang="ar" dir="rtl" className="text-left font-titre text-8xl leading-none text-orange sm:text-9xl">لمة</p>
          <h1 className="mt-6 max-w-3xl font-titre text-5xl leading-[1] sm:text-7xl">Une application pour se retrouver.</h1>
        </div>
        <p className="text-lg leading-relaxed text-encre/70">
          Vous connaissez le groupe WhatsApp familial : des dizaines de messages pour savoir qui vient au couscous,
          et quand même trois desserts sur la table. Lamma met l'invitation, les réponses et les tâches au même endroit.
        </p>
      </section>

      {/* Deux photos côte à côte */}
      <section className="mx-auto mt-14 grid max-w-7xl gap-4 px-4 sm:grid-cols-[1.4fr_1fr] sm:px-6">
        <div className="aspect-[4/3] overflow-hidden rounded-[2rem] sm:aspect-auto">
          <Photo photo={photos.piqueNique} ratio={[4, 3]} tailles="(min-width: 640px) 58vw, 100vw" prioritaire developpe />
        </div>
        <div className="aspect-[4/5] overflow-hidden rounded-[2rem]">
          <Photo photo={photos.gateauxMarocains} ratio={[4, 5]} tailles="(min-width: 640px) 40vw, 100vw" prioritaire developpe />
        </div>
      </section>

      {/* Nos principes */}
      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6" aria-labelledby="titre-principes">
        <h2 id="titre-principes" className="font-titre text-4xl sm:text-5xl">Ce qui guide nos choix</h2>
        <div className="mt-10 grid gap-10 md:grid-cols-3">
          {principes.map((principe) => (
            <div key={principe.titre} className="border-t-2 border-encre pt-5">
              <h3 className="font-titre text-2xl">{principe.titre}</h3>
              <p className="mt-2 leading-relaxed text-encre/70">{principe.texte}</p>
            </div>
          ))}
        </div>
      </section>

      {/* L'équipe et le contact */}
      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6" aria-labelledby="titre-equipe">
        <div className="grid gap-10 rounded-[2.5rem] bg-encre p-8 text-creme sm:p-12 lg:grid-cols-2">
          <div>
            <h2 id="titre-equipe" className="font-titre text-4xl sm:text-5xl">L'équipe</h2>
            <p className="mt-4 max-w-md leading-relaxed text-creme/75">
              Lamma est un projet étudiant de l'EMSI (École Marocaine des Sciences de l'Ingénieur), conçu et développé par :
            </p>
            <ul className="mt-6 space-y-3">
              {equipe.map((nom) => (
                <li key={nom} className="flex items-center gap-4">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-orange font-medium text-encre">{nom[0]}</span>
                  <span className="text-lg">{nom}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col justify-between gap-8">
            <Logo forme="symbole" className="h-16 w-fit brightness-0 invert" />
            <div>
              <h3 className="font-titre text-2xl">Nous écrire</h3>
              <p className="mt-2 text-creme/75">Une question, une idée, un souci avec vos données : nous répondons.</p>
              <a href="mailto:info@uselamma.com" className="mt-4 inline-flex items-center gap-2 font-titre text-3xl text-orange hover:underline sm:text-4xl">
                <Mail size={28} /> info@uselamma.com
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Les crédits des photos : chacune renvoie vers sa page Unsplash */}
      <section id="photos" className="mx-auto mt-24 max-w-7xl scroll-mt-28 px-4 sm:px-6" aria-labelledby="titre-photos">
        <h2 id="titre-photos" className="font-titre text-3xl">Crédits photos</h2>
        <p className="mt-2 max-w-2xl text-encre/70">
          Les photos du site viennent d'Unsplash (licence Unsplash, libre d'utilisation). Merci à leurs auteurs :
        </p>
        <ul className="mt-6 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {Object.values(photos).map((photo) => (
            <li key={photo.id}>
              <a href={`https://unsplash.com/photos/${photo.page}`} target="_blank" rel="noopener noreferrer" className="hover:underline">
                {photo.auteur}
              </a>
              <span className="text-encre/50"> · {photo.alt}</span>
            </li>
          ))}
        </ul>
      </section>

      <AppelFinal />
    </>
  )
}

export default APropos
