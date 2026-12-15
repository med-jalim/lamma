import { useLayoutEffect, useRef } from 'react'
import { animate, createDrawable, createTimeline, stagger } from 'animejs'
import { CalendarDays, MapPin } from 'lucide-react'
import { mouvementReduit } from '../../utils/mouvement'

// Un exemple d'événement (inventé) pour montrer Lamma tel qu'il est
const compteurs = [
  { libelle: 'Vient', nombre: 12, couleur: 'text-orange' },
  { libelle: 'Peut-être', nombre: 3, couleur: 'text-creme' },
  { libelle: 'Sans réponse', nombre: 2, couleur: 'text-creme/60' },
]
const invites = ['S', 'Y', 'M', 'K', 'H', 'N']
const taches = [
  { titre: 'Apporter le thé', qui: 'Youssef', faite: true },
  { titre: 'Préparer la table', qui: 'Salma', faite: true },
  { titre: 'Acheter le pain', qui: null, faite: false },
]

/*
  La scène du haut de la page d'accueil : une carte d'événement de Lamma.
  Au chargement (une seule fois), anime.js joue la « lamma » : les invités arrivent l'un après l'autre,
  les réponses se comptent, puis les tâches se cochent.
  Le HTML montre déjà l'état final : sans animation (mouvement réduit), tout est simplement affiché.
*/
function ScenePresentation() {
  const scene = useRef(null)

  useLayoutEffect(() => {
    if (mouvementReduit()) {
      return
    }
    const racine = scene.current

    const animation = createTimeline({ defaults: { ease: 'outExpo' } })
      .add(racine.querySelector('.carte-evenement'), { y: [40, 0], opacity: [0, 1], duration: 900 }, 0)
      .add(racine.querySelectorAll('.invite'), { y: [-60, 0], opacity: [0, 1], duration: 700, ease: 'outBack(2.2)', delay: stagger(90) }, 350)
      .add(racine.querySelector('.carte-taches'), { y: [40, 0], opacity: [0, 1], duration: 900 }, 900)
      .add(createDrawable(racine.querySelectorAll('.coche')), { draw: ['0 0', '0 1'], duration: 500, ease: 'inOutQuad', delay: stagger(350) }, 1500)

    // Les nombres montent de 0 jusqu'à leur valeur, en même temps que les invités arrivent
    const nombres = [...racine.querySelectorAll('.nombre')].map((element) => {
      const valeur = { n: 0 }
      return animate(valeur, {
        n: Number(element.dataset.final),
        duration: 1400,
        delay: 400,
        ease: 'outQuad',
        onUpdate: () => { element.textContent = Math.round(valeur.n) },
      })
    })

    return () => {
      animation.revert()
      nombres.forEach((n) => n.revert())
    }
  }, [])

  return (
    <div ref={scene} className="relative mx-auto w-full max-w-md pb-32" aria-label="Exemple d'événement dans Lamma" role="img">
      {/* La carte de l'événement (penchée par le div autour : anime.js ne bouge que la carte à l'intérieur) */}
      <div className="-rotate-2">
        <div className="carte-evenement rounded-[2rem] bg-encre p-6 text-creme shadow-2xl shadow-encre/20 sm:p-7">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-orange">Repas de famille</p>
          <p className="mt-3 font-titre text-3xl leading-tight">Couscous du vendredi chez Mima</p>
          <div className="mt-4 space-y-1.5 text-sm text-creme/80">
            <p className="flex items-center gap-2"><CalendarDays size={16} className="text-orange" /> Vendredi 27 décembre · 13:00</p>
            <p className="flex items-center gap-2"><MapPin size={16} className="text-orange" /> Chez Mima, Salé</p>
          </div>

          {/* Les invités qui arrivent */}
          <div className="mt-6 flex -space-x-2">
            {invites.map((lettre, index) => (
              <span key={index} className={`invite grid h-10 w-10 place-items-center rounded-full border-2 border-encre font-medium
                ${index % 2 === 0 ? 'bg-orange text-encre' : 'bg-menthe-pale text-menthe'}`}>
                {lettre}
              </span>
            ))}
            <span className="invite grid h-10 w-10 place-items-center rounded-full border-2 border-encre bg-creme/15 text-xs">+11</span>
          </div>

          {/* Les réponses */}
          <dl className="mt-6 grid grid-cols-3 gap-2">
            {compteurs.map((compteur) => (
              <div key={compteur.libelle} className="rounded-2xl bg-creme/10 p-3">
                <dt className="text-xs text-creme/60">{compteur.libelle}</dt>
                <dd className={`nombre font-titre text-3xl ${compteur.couleur}`} data-final={compteur.nombre}>{compteur.nombre}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Les tâches, posées par-dessus */}
      <div className="absolute bottom-0 right-0 w-[85%] rotate-2 sm:-right-6 lg:-right-10">
        <div className="carte-taches rounded-3xl bg-creme p-5 shadow-xl shadow-encre/15">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-menthe">Tâches · 2 sur 3</p>
          <ul className="mt-3 space-y-2.5 text-sm">
            {taches.map((tache) => (
              <li key={tache.titre} className="flex items-center gap-3">
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${tache.faite ? 'border-menthe bg-menthe' : 'border-encre/20'}`}>
                  {tache.faite && (
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="#FBF7F0" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <path className="coche" d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  )}
                </span>
                <span className={`flex-1 ${tache.faite ? 'text-encre/50 line-through' : ''}`}>{tache.titre}</span>
                {tache.qui
                  ? <span className="text-xs text-encre/60">{tache.qui}</span>
                  : <span className="rounded-full bg-orange px-2.5 py-1 text-xs font-medium">Je m'en occupe</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

export default ScenePresentation
