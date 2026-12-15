import { useEffect, useRef } from 'react'
import { createDrawable, createTimeline } from 'animejs'
import { mouvementReduit } from '../utils/mouvement'

/*
  Les trois types de messages.
  - fond, bulle : couleurs de la carte et du rond de l'icône
  - traits : le dessin de l'icône (des traits SVG qu'on « dessine » à l'apparition)
*/
const styles = {
  succes: {
    fond: 'bg-menthe-pale border-menthe/25',
    bulle: 'bg-menthe',
    traits: ['M7.5 12.5l3 3L16.5 9'], // une coche
  },
  erreur: {
    fond: 'bg-grenade/10 border-grenade/25',
    bulle: 'bg-grenade',
    traits: ['M12 7.5v5', 'M12 16.2v.01'], // un point d'exclamation
  },
  info: {
    fond: 'bg-orange/10 border-orange/30',
    bulle: 'bg-orange',
    traits: ['M12 11v5', 'M12 7.8v.01'], // un « i »
  },
}

/*
  Message affiché en haut d'un formulaire ou d'une page, avec une petite scène animée (anime.js) :
  1. la carte arrive en rebondissant
  2. le rond de l'icône grossit en tournant, une onde s'en échappe
  3. l'icône se dessine trait par trait
  4. un reflet de lumière traverse la carte
  Une erreur, en plus, secoue la carte (comme un « non » de la tête).

  Accessibilité : role="alert" pour une erreur (annoncée tout de suite par les lecteurs d'écran),
  role="status" pour le reste. Si la personne a demandé moins d'animations, tout s'affiche directement.
*/
function Alerte({ type = 'info', children }) {
  const { fond, bulle, traits } = styles[type]
  const carte = useRef(null)

  // La scène est rejouée quand le type ou le texte du message change
  const texte = typeof children === 'string' ? children : ''

  useEffect(() => {
    if (mouvementReduit()) return
    const racine = carte.current

    const scene = createTimeline({ defaults: { ease: 'outExpo' } })
      .add(racine, { y: [-18, 0], scale: [0.92, 1], opacity: [0, 1], duration: 650, ease: 'outBack(1.8)' }, 0)
      .add(racine.querySelector('.bulle'), { scale: [0, 1], rotate: [-120, 0], duration: 700, ease: 'outBack(2.2)' }, 80)
      .add(racine.querySelector('.onde'), { scale: [1, 2.4], opacity: [0.45, 0], duration: 1000, ease: 'outQuad' }, 300)
      .add(createDrawable(racine.querySelectorAll('.trait')), { draw: ['0 0', '0 1'], duration: 450, ease: 'inOutQuad' }, 380)
      .add(racine.querySelector('.texte'), { x: [8, 0], opacity: [0, 1], duration: 500 }, 200)
      .add(racine.querySelector('.reflet'), { x: ['0%', '600%'], duration: 1100, ease: 'inOutSine' }, 500)

    // Une erreur secoue la carte une fois arrivée
    if (type === 'erreur') {
      scene.add(racine, { x: [0, -7, 7, -4, 4, 0], duration: 450, ease: 'inOutSine' }, 750)
    }

    // Si le message disparaît avant la fin, on arrête la scène
    return () => scene.revert()
  }, [type, texte])

  return (
    <div
      ref={carte}
      role={type === 'erreur' ? 'alert' : 'status'}
      className={`relative mb-6 flex items-start gap-3 overflow-hidden rounded-2xl border p-3.5 pr-4 text-sm text-encre ${fond}`}
    >
      {/* Le rond de l'icône, avec son onde derrière lui */}
      <span className="relative grid h-9 w-9 shrink-0 place-items-center">
        <span aria-hidden="true" className={`onde absolute inset-0 rounded-full opacity-0 ${bulle}`} />
        <span className={`bulle relative grid h-9 w-9 place-items-center rounded-full text-white shadow-sm ${bulle}`}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.6"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {traits.map((trait) => <path key={trait} className="trait" d={trait} />)}
          </svg>
        </span>
      </span>

      <div className="texte flex-1 self-center leading-relaxed">{children}</div>

      {/* Le reflet de lumière : une bande claire et penchée qui traverse la carte une fois */}
      {/* (elle part cachée à gauche ; anime.js la fait glisser vers la droite. La bande intérieure garde son inclinaison) */}
      <span aria-hidden="true" className="reflet pointer-events-none absolute inset-y-0 -left-1/3 w-1/4">
        <span className="block h-full -skew-x-12 bg-gradient-to-r from-transparent via-white/60 to-transparent" />
      </span>
    </div>
  )
}

export default Alerte
