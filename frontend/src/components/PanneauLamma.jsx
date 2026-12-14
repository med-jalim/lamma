import { useLayoutEffect, useRef } from 'react'
import { createDrawable, createTimeline, stagger } from 'animejs'
import { mouvementReduit } from '../utils/mouvement'
import { image } from '../utils/images'

/*
  Panneau « affiche » des pages de compte (grand écran seulement).
  Le mot arabe لمة (« la réunion ») en très grand, et le logo de LAMMA
  posé dessus comme la chadda : les trois têtes qui se rassemblent.

  cote = 'gauche' (connexion…) ou 'droite' (inscription).
  À chaque changement de côté, anime.js rejoue la même petite scène :
  le mot glisse, les trois têtes retombent sur le mot, le trait se redessine,
  puis la phrase apparaît mot par mot.
*/

// Le texte change selon la page
const textes = {
  gauche: {
    photo: 'proches-ensemble.webp', // des proches, bras dessus bras dessous
    phrase: 'Vos proches vous attendent.',
    detail: 'Vos événements, les réponses de vos invités et les tâches à faire, au même endroit.',
  },
  droite: {
    photo: 'groupe-en-fete.webp', // un groupe qui fête un moment ensemble
    phrase: 'Il reste une place pour vous.',
    detail: 'Créez un événement, partagez le lien : vos proches répondent sans créer de compte.',
  },
}

function PanneauLamma({ cote }) {
  const panneau = useRef(null)
  const texte = textes[cote]

  useLayoutEffect(() => {
    if (mouvementReduit()) {
      return
    }

    const racine = panneau.current
    // Le grand mot arrive du côté d'où vient le panneau
    const depart = cote === 'droite' ? '-12%' : '12%'

    const scene = createTimeline({ defaults: { ease: 'outExpo' } })
      .add(racine.querySelector(`.photo-${cote}`), { scale: [1.15, 1], duration: 1800 }, 0)
      .add(racine.querySelector('.grand-mot'), { x: [depart, '0%'], duration: 1200, ease: 'inOutQuart' }, 0)
      .add(racine.querySelectorAll('.mot'), { y: ['110%', '0%'], opacity: [0, 1], duration: 800, delay: stagger(60) }, 350)
      .add(racine.querySelector('.detail'), { opacity: [0, 1], y: [12, 0], duration: 700 }, 700)
      .add(racine.querySelectorAll('.tete'), { y: [-90, 0], opacity: [0, 1], duration: 700, ease: 'outBack(2)', delay: stagger(110) }, 550)
      .add(createDrawable(racine.querySelector('.trait')), { draw: ['0 0', '0 1'], duration: 800, ease: 'inOutQuart' }, 900)

    // Si la page change pendant l'animation, on arrête l'ancienne
    return () => scene.pause()
  }, [cote])

  return (
    <div ref={panneau} className="relative h-full overflow-hidden rounded-[2rem] bg-encre text-creme">
      {/* Les deux photos, l'une sur l'autre : seule celle de la page actuelle est visible.
          mix-blend-luminosity les teinte avec le vert du fond (même couleur que le site). */}
      {Object.entries(textes).map(([nomCote, t]) => (
        <img
          key={nomCote}
          src={image(t.photo)}
          alt=""
          loading="lazy"
          className={`photo-${nomCote} absolute inset-0 h-full w-full object-cover mix-blend-luminosity transition-opacity duration-1000 ${
            nomCote === cote ? 'opacity-45' : 'opacity-0'
          }`}
        />
      ))}

      {/* Dégradé : fond plus sombre en haut (phrase) et en bas (grand mot) pour la lisibilité */}
      <div className="absolute inset-0 bg-gradient-to-b from-encre via-encre/20 to-encre/90" />

      {/* La phrase, en haut */}
      <div className="absolute inset-x-12 top-12 max-w-md">
        <h2 key={cote} className="font-titre text-5xl leading-[1.05] 2xl:text-6xl">
          {texte.phrase.split(' ').map((mot, index) => (
            // overflow-hidden : chaque mot « monte » depuis sous sa ligne
            <span key={index} className="inline-block overflow-hidden pb-1 align-bottom">
              <span className="mot inline-block">{mot}&nbsp;</span>
            </span>
          ))}
        </h2>
        <p key={`detail-${cote}`} className="detail mt-5 max-w-sm text-lg leading-relaxed text-creme/70">
          {texte.detail}
        </p>
      </div>

      {/* Le grand mot لمة, coupé par le bas du panneau, avec le logo en guise de chadda */}
      <div className="grand-mot absolute -bottom-[0.3em] right-[0.06em] text-[26rem] leading-none 2xl:text-[30rem]" aria-hidden="true">
        <span lang="ar" className="font-titre text-creme">لمة</span>

        <svg viewBox="70 170 200 160" className="absolute left-[39%] top-[1%] w-[0.55em]">
          <g fill="#F07A1E">
            <circle className="tete" cx="99.3" cy="203.2" r="19" />
            <circle className="tete" cx="170.1" cy="219.5" r="19" />
            <circle className="tete" cx="240.8" cy="203.2" r="19" />
          </g>
          <path
            className="trait"
            d="M99.3 244 C99.3 320.2 170.1 320.2 170.1 260.3 C170.1 320.2 240.8 320.2 240.8 244"
            fill="none" stroke="#F07A1E" strokeWidth="24.5" strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  )
}

export default PanneauLamma
