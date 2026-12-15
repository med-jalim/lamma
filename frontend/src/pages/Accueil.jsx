import { Link } from 'react-router-dom'
import { ArrowRight, BellRing, Link2, ListChecks, UsersRound } from 'lucide-react'
import Seo from '../components/Seo'
import Logo from '../components/Logo'
import EnTetePublic from '../components/public/EnTetePublic'
import PiedDePage from '../components/public/PiedDePage'
import ScenePresentation from '../components/public/ScenePresentation'
import QuestionsFrequentes from '../components/public/QuestionsFrequentes'

// Les trois étapes de « Comment ça marche »
const etapes = [
  { titre: 'Créez l\'événement', texte: 'La date, le lieu, le nombre de places. Un repas, un anniversaire, une sortie : deux minutes suffisent.' },
  { titre: 'Invitez vos proches', texte: 'Par e-mail ou avec un lien à partager sur WhatsApp. Ils répondent en un clic, sans créer de compte.' },
  { titre: 'Partagez les tâches', texte: 'Le gâteau, le thé, la décoration : chacun dit « Je m\'en occupe », et vous voyez ce qu\'il reste à faire.' },
]

/*
  Page d'accueil publique (uselamma.com) : ce que Google et les visiteurs découvrent en premier.
  Une personne déjà connectée est envoyée directement vers ses événements (voir App.jsx).
*/
function Accueil() {
  return (
    <div className="overflow-x-clip">
      <Seo
        description="Lamma organise vos repas de famille, anniversaires et sorties : invitations par e-mail, réponses en direct, rappels et tâches partagées. Gratuit."
        chemin="/"
      />
      <EnTetePublic />

      <main>
        {/* 1. Le haut de page : la promesse, et un vrai événement Lamma qui s'anime */}
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pt-8 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pt-16">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-menthe">Repas de famille · anniversaires · sorties</p>
            <h1 className="mt-5 font-titre text-6xl leading-[0.95] sm:text-7xl lg:text-8xl">On se retrouve quand&nbsp;?</h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-encre/70">
              Lamma réunit l'invitation, les réponses de vos proches et la liste des choses à faire.
              Plus besoin de tout suivre dans le groupe WhatsApp.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/inscription" className="flex h-14 items-center gap-2 rounded-2xl bg-orange px-6 text-lg font-medium text-encre transition-colors hover:bg-orange-fonce">
                Organiser un événement <ArrowRight size={20} />
              </Link>
              <Link to="/connexion" className="flex h-14 items-center rounded-2xl px-5 font-medium hover:bg-encre/5">J'ai déjà un compte</Link>
            </div>
            <p className="mt-5 text-sm text-encre/60">Gratuit · Vos invités répondent sans créer de compte</p>
          </div>

          <ScenePresentation />
        </section>

        {/* 2. Le nom : لمة */}
        <section className="mx-auto mt-28 max-w-6xl px-4 sm:px-6" aria-labelledby="titre-nom">
          <div className="grid items-center gap-8 overflow-hidden rounded-[2.5rem] bg-encre p-8 text-creme sm:p-12 lg:grid-cols-[auto_1fr] lg:gap-16">
            <p lang="ar" dir="rtl" className="font-titre text-[7rem] leading-none text-orange sm:text-[10rem]">لمة</p>
            <div>
              <h2 id="titre-nom" className="font-titre text-4xl leading-tight sm:text-5xl">Pourquoi « Lamma » ?</h2>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-creme/75">
                En darija, la <em>lamma</em>, c'est quand tout le monde se retrouve : la famille autour de la table,
                les amis un vendredi soir. Notre logo, ce sont trois têtes qui se rapprochent.
              </p>
              <Logo forme="symbole" className="mt-6 h-12 brightness-0 invert" />
            </div>
          </div>
        </section>

        {/* 3. Comment ça marche */}
        <section className="mx-auto mt-28 max-w-6xl px-4 sm:px-6" aria-labelledby="titre-etapes">
          <h2 id="titre-etapes" className="max-w-xl font-titre text-4xl leading-tight sm:text-5xl">Trois étapes, et tout le monde est là.</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-6">
            {etapes.map((etape, index) => (
              <li key={etape.titre} className="border-t-2 border-encre pt-5">
                <p className="font-mono text-sm text-orange-fonce">0{index + 1}</p>
                <h3 className="mt-3 font-titre text-2xl">{etape.titre}</h3>
                <p className="mt-2 leading-relaxed text-encre/70">{etape.texte}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 4. Ce que Lamma fait pour vous : une grande case et quatre petites */}
        <section className="mx-auto mt-28 max-w-6xl px-4 sm:px-6" aria-labelledby="titre-fonctions">
          <h2 id="titre-fonctions" className="font-titre text-4xl sm:text-5xl">Ce qui change</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-6">
            <article className="rounded-[2rem] bg-creme p-7 md:col-span-4 md:row-span-2">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-menthe">Les réponses en direct</p>
              <h3 className="mt-3 max-w-md font-titre text-3xl leading-tight">Vous savez qui vient, sans relancer personne.</h3>
              <p className="mt-3 max-w-md leading-relaxed text-encre/70">
                Chaque réponse arrive dans vos compteurs. Vous fixez le nombre de places et d'accompagnants ;
                au-delà, Lamma tient la liste d'attente et confirme le suivant quand une place se libère.
              </p>
              <ul className="mt-6 flex flex-wrap gap-2 text-sm font-medium">
                <li className="rounded-full bg-menthe px-3 py-1.5 text-creme">Vient</li>
                <li className="rounded-full bg-orange/15 px-3 py-1.5 text-orange-fonce">Peut-être</li>
                <li className="rounded-full bg-encre/10 px-3 py-1.5 text-encre/60">Ne vient pas</li>
                <li className="rounded-full bg-grenade/10 px-3 py-1.5 text-grenade">Liste d'attente</li>
              </ul>
            </article>
            <article className="rounded-[2rem] bg-orange p-6 md:col-span-2">
              <BellRing size={26} />
              <h3 className="mt-4 font-titre text-2xl">Des rappels automatiques</h3>
              <p className="mt-2 leading-relaxed text-encre/80">7 jours puis 2 jours avant, pour ceux qui n'ont pas répondu.</p>
            </article>
            <article className="rounded-[2rem] bg-menthe p-6 text-creme md:col-span-2">
              <ListChecks size={26} />
              <h3 className="mt-4 font-titre text-2xl">Des listes prêtes</h3>
              <p className="mt-2 leading-relaxed text-creme/80">Anniversaire, mariage, repas de famille : partez d'un modèle de tâches.</p>
            </article>
            <article className="rounded-[2rem] border-2 border-encre/10 p-6 md:col-span-3">
              <UsersRound size={26} className="text-menthe" />
              <h3 className="mt-4 font-titre text-2xl">À plusieurs</h3>
              <p className="mt-2 leading-relaxed text-encre/70">Ajoutez des co-organisateurs : vous préparez l'événement ensemble.</p>
            </article>
            <article className="rounded-[2rem] border-2 border-encre/10 p-6 md:col-span-3">
              <Link2 size={26} className="text-menthe" />
              <h3 className="mt-4 font-titre text-2xl">Un lien à partager</h3>
              <p className="mt-2 leading-relaxed text-encre/70">Une page pour l'événement, à envoyer dans le groupe : date, lieu et carte.</p>
            </article>
          </div>
        </section>

        {/* 5. Questions fréquentes */}
        <QuestionsFrequentes />

        {/* 6. Dernier appel */}
        <section className="mx-auto mt-28 max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-8 rounded-[2.5rem] bg-orange p-8 sm:p-12 lg:flex-row lg:items-center">
            <h2 className="max-w-2xl font-titre text-4xl leading-tight sm:text-5xl">La prochaine lamma commence ici.</h2>
            <Link to="/inscription" className="flex h-14 shrink-0 items-center gap-2 rounded-2xl bg-encre px-6 text-lg font-medium text-creme hover:bg-encre/90">
              Créer mon compte <ArrowRight size={20} />
            </Link>
          </div>
        </section>
      </main>

      <PiedDePage />
    </div>
  )
}

export default Accueil
