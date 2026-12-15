import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import Seo from '../components/Seo'
import Logo from '../components/Logo'
import Photo from '../components/public/Photo'
import ScenePresentation from '../components/public/ScenePresentation'
import PhraseQuiSAllume from '../components/public/PhraseQuiSAllume'
import MotQuiChange from '../components/public/MotQuiChange'
import Bandeau from '../components/public/Bandeau'
import Ruban from '../components/public/Ruban'
import QuestionsFrequentes from '../components/public/QuestionsFrequentes'
import AppelFinal from '../components/public/AppelFinal'
import { EcranInvitations, EcranReponseInvite, EcranTaches, Telephone } from '../components/public/Ecrans'
import { occasions } from '../data/occasions'
import { photos } from '../utils/photos'
import { usePauseHorsEcran } from '../utils/defilement'

// Les trois étapes, chacune avec l'écran de Lamma qui lui correspond
const etapes = [
  { titre: 'Créez l\'événement et invitez', texte: 'La date, le lieu, le nombre de places. Puis collez les adresses e-mail de vos proches : chacun reçoit son invitation.', Ecran: EcranInvitations },
  { titre: 'Ils répondent en un clic', texte: 'Sans compte ni mot de passe : « Je viens », « Peut-être » ou « Je ne viens pas », avec le nombre d\'accompagnants.', Ecran: EcranReponseInvite },
  { titre: 'Chacun prend sa part', texte: 'Le thé, le pain, le dessert : chacun dit « Je m\'en occupe », et vous voyez ce qu\'il reste à faire.', Ecran: EcranTaches },
]

// Les trois photos « Polaroid » de la section لمة : la photo, sa légende et sa place (position + inclinaison)
// La photo du bas est la première de la liste : elle passe dessous, et aucune légende n'est cachée
const polaroids = [
  { photo: photos.plage, legende: 'Dimanche à la plage', place: 'bottom-4 left-[22%] -rotate-2 sm:bottom-6' },
  { photo: photos.grandeTablee, legende: 'Vendredi chez Mima', place: 'left-[4%] top-8 -rotate-6' },
  { photo: photos.mainsHenne, legende: 'La soirée henné', place: 'right-[4%] top-28 rotate-6 sm:top-16' },
]

/*
  Une bulle de réponse qui flotte près de la photo d'accueil (comme une notification de Lamma).
  L'inclinaison est sur le cadre extérieur, le flottement sur l'intérieur : deux éléments,
  pour que les deux mouvements (transform) ne s'écrasent pas.
*/
function Bulle({ lettre, couleur, className, retard = '', children }) {
  return (
    <div className={`absolute z-10 ${className}`} aria-hidden="true">
      <div className={`flotte flex items-center gap-2.5 rounded-2xl bg-creme py-2 pl-2 pr-4 text-sm shadow-lg ${retard}`}>
        <span className={`grid size-8 place-items-center rounded-full font-medium ${couleur}`}>{lettre}</span>
        <span className="whitespace-nowrap">{children}</span>
      </div>
    </div>
  )
}

/*
  Page d'accueil publique (uselamma.com) : ce que Google et les visiteurs découvrent en premier.
  Une personne déjà connectée est envoyée directement vers ses événements (voir App.jsx).
  Le « moment signature » : la phrase sur fond sombre dont les mots s'allument au défilement.
*/
function Accueil() {
  const hautDePage = useRef(null)
  usePauseHorsEcran(hautDePage) // les bulles arrêtent de flotter quand on a défilé plus bas

  return (
    <>
      <Seo
        description="Lamma organise vos repas de famille, anniversaires et sorties : invitations par e-mail, réponses en direct, rappels et tâches partagées. Gratuit."
        chemin="/"
      />

      {/* 1. Le haut de page : la promesse, et un événement Lamma qui s'anime devant une vraie tablée */}
      <section ref={hautDePage} className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-8 sm:px-6 lg:grid-cols-[1fr_1fr] lg:pt-14">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-menthe">Repas de famille · anniversaires · sorties</p>
          <h1 className="mt-5 font-titre text-5xl leading-[1.05] sm:text-7xl lg:text-6xl xl:text-7xl">
            On se retrouve pour <MotQuiChange />
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-encre/70">
            Lamma réunit l'invitation, les réponses de vos proches et la liste des choses à faire.
            Plus besoin de tout suivre dans le groupe WhatsApp.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/inscription" className="flex h-14 items-center gap-2 rounded-2xl bg-orange px-6 text-lg font-medium text-encre transition-colors hover:bg-orange-fonce active:scale-[0.98]">
              Organiser un événement <ArrowRight size={20} />
            </Link>
            <Link to="/comment-ca-marche" className="flex h-14 items-center rounded-2xl px-5 font-medium hover:bg-encre/5">Voir comment ça marche</Link>
          </div>
          <p className="mt-5 text-sm text-encre/60">Gratuit · Vos invités répondent sans créer de compte</p>
        </div>

        <div className="relative">
          {/* La photo derrière la scène ; sur téléphone elle forme un bandeau au-dessus */}
          <div className="absolute inset-x-0 top-0 h-56 overflow-hidden rounded-[2.5rem] sm:h-72 lg:inset-y-0 lg:right-0 lg:left-16 lg:h-auto">
            <Photo photo={photos.tableRonde} ratio={[4, 5]} tailles="(min-width: 1024px) 45vw, 100vw" prioritaire />
          </div>
          <div className="relative px-4 pt-36 sm:px-10 sm:pt-48 lg:py-12 lg:pl-0 lg:pr-10">
            <ScenePresentation />
          </div>

          {/* Des bulles de réponses qui flottent autour de la photo */}
          <Bulle lettre="K" couleur="bg-menthe text-creme" className="right-3 top-3 rotate-3 lg:-right-4 lg:top-6">
            <strong>Karim</strong> : Je viens !
          </Bulle>
          <Bulle lettre="S" couleur="bg-orange" className="-left-4 bottom-10 hidden -rotate-3 lg:block" retard="[animation-delay:1.3s]">
            <strong>Salma</strong> s'occupe du gâteau
          </Bulle>
          <Bulle lettre="N" couleur="bg-grenade text-creme" className="-right-6 top-[46%] hidden rotate-2 xl:block" retard="[animation-delay:2.4s]">
            <strong>Nadia</strong> : On arrive à 4 !
          </Bulle>
        </div>
      </section>

      {/* Le bandeau orange des occasions qui défile */}
      <div className="mt-24">
        <Bandeau />
      </div>

      {/* 2. Les occasions : un ruban de photos penchées, chacune mène à sa page d'idées */}
      <section className="mt-24" aria-labelledby="titre-occasions">
        <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4 px-4 sm:px-6">
          <h2 id="titre-occasions" className="max-w-xl font-titre text-4xl leading-tight sm:text-5xl">Une lamma pour chaque occasion</h2>
          <Link to="/occasions" className="flex items-center gap-1 font-medium text-menthe hover:underline">Toutes les idées <ArrowUpRight size={18} /></Link>
        </div>
        <Ruban libelle="Les idées d'occasions">
          {occasions.map((occasion, index) => (
            // Une carte sur deux penche à gauche, l'autre à droite ; elles se redressent au survol
            <li key={occasion.slug} className={`w-64 shrink-0 snap-start transition-transform duration-300 hover:rotate-0 sm:w-72 ${index % 2 === 0 ? '-rotate-2' : 'rotate-2'}`}>
              <Link to={`/occasions/${occasion.slug}`} className="cadre-photo group block">
                <div className="aspect-[3/4] overflow-hidden rounded-3xl">
                  <Photo photo={occasion.photo} ratio={[3, 4]} tailles="18rem" />
                </div>
                <p className="mt-3 font-titre text-xl group-hover:text-orange-fonce">{occasion.titre}</p>
                <p className="text-sm text-encre/60">{occasion.accroche}</p>
              </Link>
            </li>
          ))}
        </Ruban>
      </section>

      {/* 3. Le moment signature : la phrase qui s'allume en défilant */}
      <section className="mt-24 bg-encre py-28 sm:py-36" aria-label="Ce que Lamma change">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <PhraseQuiSAllume texte="Plus de « tu viens ? » restés sans réponse. Plus de trois desserts et pas de pain. Juste une *lamma* où chacun sait qui vient, quand, et ce qu'il apporte." />
        </div>
      </section>

      {/* 4. Comment ça marche, en trois écrans */}
      <section className="mx-auto mt-28 max-w-7xl px-4 sm:px-6" aria-labelledby="titre-etapes">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="titre-etapes" className="max-w-xl font-titre text-4xl leading-tight sm:text-5xl">Trois étapes, et tout le monde est là.</h2>
          <Link to="/fonctionnalites" className="flex items-center gap-1 font-medium text-menthe hover:underline">Toutes les fonctionnalités <ArrowUpRight size={18} /></Link>
        </div>
        <ol className="mt-14 grid gap-14 md:grid-cols-3 md:gap-8">
          {etapes.map(({ titre, texte, Ecran }, index) => (
            <li key={titre}>
              <Telephone className="scale-95"><Ecran /></Telephone>
              <p className="mt-8 font-mono text-sm text-orange-fonce">Étape {index + 1}</p>
              <h3 className="mt-2 font-titre text-2xl">{titre}</h3>
              <p className="mt-2 leading-relaxed text-encre/70">{texte}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 5. Le nom : لمة, avec une grande tablée */}
      <section className="mx-auto mt-28 max-w-7xl px-4 sm:px-6" aria-labelledby="titre-nom">
        <div className="grid overflow-hidden rounded-[2.5rem] bg-menthe text-creme lg:grid-cols-2">
          <div className="p-8 sm:p-12">
            <p lang="ar" dir="rtl" className="text-left font-titre text-[7rem] leading-none text-creme sm:text-[9rem]">لمة</p>
            <h2 id="titre-nom" className="mt-6 font-titre text-4xl leading-tight sm:text-5xl">Pourquoi « Lamma » ?</h2>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-creme/85">
              En darija, la <em>lamma</em>, c'est quand tout le monde se retrouve : la famille autour de la table,
              les amis un vendredi soir. Notre logo, ce sont trois têtes qui se rapprochent.
            </p>
            <div className="mt-8 flex items-center gap-5">
              <Logo forme="symbole" className="h-12 brightness-0 invert" />
              <Link to="/a-propos" className="flex items-center gap-1 font-medium underline-offset-4 hover:underline">Notre histoire <ArrowUpRight size={18} /></Link>
            </div>
          </div>
          {/* Trois photos façon Polaroid, posées en désordre ; au survol, une photo se redresse et passe devant */}
          <div className="relative min-h-[26rem] p-8 sm:min-h-[30rem]">
            {polaroids.map((polaroid) => (
              <figure key={polaroid.legende}
                className={`absolute w-[46%] max-w-72 bg-creme p-2 pb-1 sm:w-[58%] sm:p-3 sm:pb-2 shadow-xl transition-transform duration-300 hover:z-10 hover:rotate-0 hover:scale-105 ${polaroid.place}`}>
                <div className="aspect-square overflow-hidden">
                  <Photo photo={polaroid.photo} ratio={[1, 1]} tailles="18rem" />
                </div>
                <figcaption className="py-2 text-center font-titre text-sm text-encre sm:text-lg">{polaroid.legende}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Questions fréquentes (une sélection) */}
      <section className="mx-auto mt-28 max-w-3xl px-4 sm:px-6" aria-labelledby="titre-questions">
        <h2 id="titre-questions" className="font-titre text-4xl sm:text-5xl">Questions fréquentes</h2>
        <div className="mt-8"><QuestionsFrequentes /></div>
        <Link to="/questions" className="mt-6 inline-flex items-center gap-1 font-medium text-menthe hover:underline">Toutes les questions <ArrowUpRight size={18} /></Link>
      </section>

      {/* 7. Dernier appel, sur une photo de thé */}
      <AppelFinal />
    </>
  )
}

export default Accueil
