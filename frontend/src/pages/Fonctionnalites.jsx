import { useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import Seo from '../components/Seo'
import Photo from '../components/public/Photo'
import AppelFinal from '../components/public/AppelFinal'
import {
  EcranAttente, EcranEquipe, EcranInvitations, EcranLien, EcranRappel, EcranReponses, EcranTaches, Telephone,
} from '../components/public/Ecrans'
import { photos } from '../utils/photos'

// Chaque fonctionnalité : un titre, un texte, ce qu'elle fait concrètement, et son écran
const fonctionnalites = [
  {
    titre: 'Invitez tout le monde d\'un coup',
    texte: 'Collez les adresses e-mail telles quelles, ou importez un fichier CSV. Chaque personne reçoit son invitation avec son lien personnel.',
    points: ['Virgules, espaces ou retours à la ligne : peu importe', 'Les adresses en double sont ignorées', 'Un lien personnel par invité, sans compte'],
    Ecran: EcranInvitations,
  },
  {
    titre: 'Les réponses arrivent en direct',
    texte: 'Je viens, Peut-être, Je ne viens pas : chaque réponse met vos compteurs à jour. Vous savez combien de couverts prévoir.',
    points: ['Le nombre d\'accompagnants de chacun', 'Le régime alimentaire, si l\'invité le précise', 'Une réponse modifiable jusqu\'au bout'],
    Ecran: EcranReponses,
  },
  {
    titre: 'Une liste d\'attente qui se gère seule',
    texte: 'Fixez le nombre de places. Au-delà, les « Je viens » attendent leur tour ; dès qu\'une place se libère, la personne suivante est confirmée et prévenue.',
    points: ['Places et accompagnants comptés ensemble', 'L\'ordre d\'arrivée est respecté', 'Un e-mail au moment où la place se libère'],
    Ecran: EcranAttente,
  },
  {
    titre: 'Des rappels, sans relancer vous-même',
    texte: 'Ceux qui n\'ont pas répondu reçoivent un rappel 7 jours puis 2 jours avant. Si vous changez la date ou le lieu, vos invités sont prévenus.',
    points: ['Rappels automatiques à J-7 et J-2', 'Un e-mail si l\'événement change ou est annulé', 'Un rappel la veille pour chaque tâche confiée'],
    Ecran: EcranRappel,
  },
  {
    titre: 'Des tâches partagées',
    texte: 'Le gâteau, le pain, la décoration : créez les tâches ou partez d\'un modèle, puis chacun dit « Je m\'en occupe ».',
    points: ['Des modèles par catégorie : anniversaire, mariage, repas…', 'Une échéance et une priorité par tâche', 'En liste ou en colonnes, à faire, en cours, terminée'],
    Ecran: EcranTaches,
  },
  {
    titre: 'Organisez à plusieurs',
    texte: 'Ajoutez vos co-organisateurs : ils modifient l\'événement, invitent et répartissent les tâches avec vous.',
    points: ['Les mêmes droits que vous sur l\'événement', 'Chacun voit les mêmes réponses en direct'],
    Ecran: EcranEquipe,
  },
  {
    titre: 'Un lien à coller dans le groupe',
    texte: 'Avec la visibilité « par lien », l\'événement a sa page : date, lieu et carte. Collée dans WhatsApp, elle s\'affiche avec son titre et sa date.',
    points: ['Un aperçu propre dans les discussions', 'Le lien de la carte pour trouver le lieu', 'Jamais proposé aux moteurs de recherche'],
    Ecran: EcranLien,
  },
]

/*
  Page « Fonctionnalités ».
  Sur grand écran : le texte défile à gauche, le téléphone reste en place à droite (sticky)
  et change d'écran selon la fonctionnalité lue. C'est le « moment signature » de la page.
  Sur téléphone : chaque fonctionnalité affiche simplement son propre écran.
*/
function Fonctionnalites() {
  const [active, setActive] = useState(0)
  const blocs = useRef([])

  // On observe chaque bloc : celui qui passe au milieu de l'écran devient la fonctionnalité active
  useEffect(() => {
    const observateur = new IntersectionObserver((entrees) => {
      entrees.forEach((entree) => {
        if (entree.isIntersecting) {
          setActive(Number(entree.target.dataset.index))
        }
      })
    }, { rootMargin: '-50% 0px -50% 0px' }) // une ligne fine au milieu de l'écran
    blocs.current.forEach((bloc) => observateur.observe(bloc))
    return () => observateur.disconnect()
  }, [])

  const EcranActif = fonctionnalites[active].Ecran

  return (
    <>
      <Seo
        titre="Fonctionnalités"
        description="Invitations par e-mail, réponses en direct, liste d'attente, rappels automatiques, tâches partagées et co-organisateurs : tout ce que fait Lamma."
        chemin="/fonctionnalites"
      />

      {/* Le haut de page : un titre et deux photos qui se chevauchent */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-10 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pt-16">
        <div>
          <h1 className="font-titre text-5xl leading-[1] sm:text-7xl">Tout ce qu'il faut pour se retrouver.</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-encre/70">
            Des invitations aux tâches, Lamma s'occupe de l'organisation pour que vous profitiez de la soirée.
            Voici, une par une, ce que fait l'application.
          </p>
        </div>
        <div className="relative h-80 sm:h-96">
          <div className="absolute right-0 top-0 h-[85%] w-[70%] overflow-hidden rounded-[2rem]">
            <Photo photo={photos.assiettes} ratio={[4, 5]} tailles="(min-width: 1024px) 30vw, 70vw" prioritaire />
          </div>
          <div className="absolute bottom-0 left-0 h-[55%] w-[48%] overflow-hidden rounded-[2rem] border-8 border-menthe-pale">
            <Photo photo={photos.verresMenthe} ratio={[1, 1]} tailles="(min-width: 1024px) 20vw, 48vw" prioritaire />
          </div>
        </div>
      </section>

      {/* Les fonctionnalités, avec le téléphone qui reste en place sur grand écran */}
      <section className="mx-auto mt-24 grid max-w-7xl gap-16 px-4 sm:px-6 lg:grid-cols-[1fr_22rem] lg:gap-24" aria-label="Les fonctionnalités">
        <ol>
          {fonctionnalites.map(({ titre, texte, points, Ecran }, index) => (
            <li key={titre} ref={(bloc) => { blocs.current[index] = bloc }} data-index={index}
              className={`border-t border-encre/10 py-14 transition-opacity duration-500 lg:flex lg:min-h-[75vh] lg:flex-col lg:justify-center ${index === active ? 'lg:opacity-100' : 'lg:opacity-35'}`}>
              <p className="font-mono text-sm text-orange-fonce">{String(index + 1).padStart(2, '0')} / {String(fonctionnalites.length).padStart(2, '0')}</p>
              <h2 className="mt-3 max-w-xl font-titre text-4xl leading-tight sm:text-5xl">{titre}</h2>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-encre/70">{texte}</p>
              <ul className="mt-6 space-y-2.5">
                {points.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-menthe text-creme"><Check size={14} strokeWidth={3} /></span>
                    {point}
                  </li>
                ))}
              </ul>
              {/* Sur téléphone et tablette : l'écran de cette fonctionnalité, juste en dessous */}
              <Telephone className="mt-10 lg:hidden"><Ecran /></Telephone>
            </li>
          ))}
        </ol>

        {/* Sur grand écran : un seul téléphone, collé en haut pendant le défilement */}
        <div className="hidden lg:block">
          <div className="sticky top-28">
            <Telephone>
              {/* key : React recrée l'écran à chaque changement, ce qui rejoue son apparition */}
              <div key={active} className="apparaitre space-y-3"><EcranActif /></div>
            </Telephone>
            <p className="mt-5 text-center text-sm text-encre/60">{fonctionnalites[active].titre}</p>
          </div>
        </div>
      </section>

      <AppelFinal titre="Essayez avec votre prochaine lamma." />
    </>
  )
}

export default Fonctionnalites
