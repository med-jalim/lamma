import { useCallback, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import Seo from '../components/Seo'
import Photo from '../components/public/Photo'
import AppelFinal from '../components/public/AppelFinal'
import { useProgressionDefilement } from '../utils/defilement'
import { photos } from '../utils/photos'

// Le parcours de l'organisateur, étape par étape
const etapesOrganisateur = [
  { titre: 'Créez votre compte', texte: 'Un prénom, un nom, une adresse e-mail et un mot de passe. Vous confirmez l\'adresse avec le lien reçu par e-mail.' },
  { titre: 'Décrivez l\'événement', texte: 'Le titre, la catégorie, la date, le lieu et le lien de la carte. Puis le nombre de places, d\'accompagnants, et qui peut voir l\'événement.' },
  { titre: 'Publiez-le', texte: 'L\'événement reste un brouillon tant que vous le préparez ; publiez-le quand tout est prêt.' },
  { titre: 'Invitez vos proches', texte: 'Collez les adresses e-mail ou importez un fichier CSV. Avec la visibilité « par lien », partagez aussi la page dans vos discussions.' },
  { titre: 'Suivez les réponses', texte: 'Les compteurs se mettent à jour à chaque réponse. La liste d\'attente et les rappels fonctionnent tout seuls.' },
  { titre: 'Répartissez les tâches', texte: 'Créez les tâches ou partez d\'un modèle, confiez-les ou laissez chacun choisir.' },
  { titre: 'Le jour J', texte: 'L\'événement passe « en cours » puis « terminé » tout seul. Il vous reste à profiter de la lamma.' },
]

// Le parcours d'un invité
const etapesInvite = [
  { titre: 'Il reçoit un e-mail', texte: 'Avec le titre, la date, le lieu, et son lien personnel.' },
  { titre: 'Il répond en un clic', texte: 'Je viens, Peut-être ou Je ne viens pas, avec ses accompagnants et son régime alimentaire. Sans compte.' },
  { titre: 'Il reste au courant', texte: 'Un rappel s\'il n\'a pas répondu, un e-mail si la date ou le lieu change. Il peut changer d\'avis avec le même lien.' },
  { titre: 'Il donne un coup de main', texte: 'S\'il a un compte Lamma, il voit les tâches de l\'événement et prend celles qui sont libres.' },
]

/*
  Une liste d'étapes reliées par une ligne verticale.
  La ligne orange se remplit au rythme du défilement (liée au scroll, elle se vide si on remonte).
  On change directement le style de la ligne (pas d'état React) : rien d'autre n'a besoin d'être réaffiché.
  Attention : on part de [transform:scaleY(0)] et pas de la classe scale-y-0, qui utilise une autre
  propriété CSS (scale) : elle s'ajouterait à notre transform et la ligne resterait invisible.
*/
function Parcours({ etapes, couleur }) {
  const liste = useRef(null)
  const remplissage = useRef(null)

  const quandChange = useCallback((progression) => {
    remplissage.current.style.transform = `scaleY(${progression})`
  }, [])
  useProgressionDefilement(liste, quandChange)

  return (
    <ol ref={liste} className="relative mt-10 space-y-10 pl-14">
      {/* La ligne grise, et par-dessus la ligne de couleur qui se remplit */}
      <span className="absolute bottom-2 left-[1.15rem] top-2 w-0.5 bg-encre/10" aria-hidden="true" />
      <span ref={remplissage} className={`absolute bottom-2 left-[1.15rem] top-2 w-0.5 origin-top [transform:scaleY(0)] ${couleur}`} aria-hidden="true" />
      {etapes.map((etape, index) => (
        <li key={etape.titre} className="relative">
          <span className="absolute -left-14 grid h-10 w-10 place-items-center rounded-full bg-creme font-mono text-sm font-medium ring-4 ring-menthe-pale">
            {index + 1}
          </span>
          <h3 className="pt-1.5 font-titre text-2xl">{etape.titre}</h3>
          <p className="mt-2 max-w-md leading-relaxed text-encre/70">{etape.texte}</p>
        </li>
      ))}
    </ol>
  )
}

// Page « Comment ça marche » : le parcours de l'organisateur, puis celui de l'invité
function CommentCaMarche() {
  return (
    <>
      <Seo
        titre="Comment ça marche"
        description="Créer un événement, inviter vos proches par e-mail, suivre les réponses et partager les tâches : le parcours complet de l'organisateur et de l'invité sur Lamma."
        chemin="/comment-ca-marche"
      />

      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:pt-16">
        <h1 className="max-w-4xl font-titre text-5xl leading-[1] sm:text-7xl">De l'idée à la table, étape par étape.</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-encre/70">
          Deux personnes utilisent Lamma : celle qui organise, et celles qui sont invitées.
          Voici ce que fait chacune, du premier clic au jour J.
        </p>
        <div className="mt-12 aspect-[16/9] overflow-hidden rounded-[2.5rem] sm:aspect-[21/9]">
          <Photo photo={photos.bolPartage} ratio={[21, 9]} tailles="100vw" prioritaire developpe />
        </div>
      </section>

      <section className="mx-auto mt-24 grid max-w-7xl gap-20 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <div aria-labelledby="titre-organisateur">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-orange-fonce">Vous organisez</p>
          <h2 id="titre-organisateur" className="mt-3 font-titre text-4xl sm:text-5xl">L'organisateur</h2>
          <Parcours etapes={etapesOrganisateur} couleur="bg-orange" />
        </div>
        <div aria-labelledby="titre-invite" className="lg:pt-40">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-menthe">Vous êtes invité</p>
          <h2 id="titre-invite" className="mt-3 font-titre text-4xl sm:text-5xl">L'invité</h2>
          <Parcours etapes={etapesInvite} couleur="bg-menthe" />
          <div className="mt-14 aspect-[4/3] overflow-hidden rounded-[2rem]">
            <Photo photo={photos.theTapis} ratio={[4, 3]} tailles="(min-width: 1024px) 45vw, 100vw" developpe />
          </div>
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 rounded-[2.5rem] bg-creme p-8 sm:flex-row sm:items-center sm:p-12">
          <p className="max-w-xl font-titre text-3xl leading-tight">Envie de voir chaque écran en détail ?</p>
          <Link to="/fonctionnalites" className="flex h-12 shrink-0 items-center gap-2 rounded-xl bg-encre px-5 font-medium text-creme hover:bg-encre/90">
            Les fonctionnalités <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      <AppelFinal />
    </>
  )
}

export default CommentCaMarche
