import { useEffect, useRef, useState } from 'react'
import { animate, createDrawable } from 'animejs'
import { mouvementReduit } from '../../utils/mouvement'

// Les occasions qui défilent dans le titre, chacune avec sa couleur
const mots = [
  { texte: 'un couscous', couleur: 'text-orange-fonce' },
  { texte: 'un ftour', couleur: 'text-menthe' },
  { texte: 'un mariage', couleur: 'text-grenade' },
  { texte: 'la plage', couleur: 'text-orange-fonce' },
  { texte: 'un goûter', couleur: 'text-menthe' },
  { texte: 'l\'Aïd', couleur: 'text-grenade' },
]

/*
  Le mot du grand titre qui change toutes les 2,4 secondes (« On se retrouve pour un couscous ? »),
  souligné d'un trait dessiné à la main qui se redessine à chaque mot.
  Pour les lecteurs d'écran et Google, le titre reste fixe : ce mot est masqué (aria-hidden)
  et remplacé par un texte invisible, « une lamma ? ».
  Avec le mouvement réduit, le premier mot reste affiché.
*/
function MotQuiChange() {
  const [index, setIndex] = useState(0)
  const mot = useRef(null)
  const trait = useRef(null)

  // Toutes les 2,4 s on passe au mot suivant (on revient au premier après le dernier)
  useEffect(() => {
    if (mouvementReduit()) {
      return
    }
    const minuteur = setInterval(() => setIndex((actuel) => (actuel + 1) % mots.length), 2400)
    return () => clearInterval(minuteur)
  }, [])

  // À chaque nouveau mot : il monte en place, puis le trait se dessine dessous
  useEffect(() => {
    if (mouvementReduit()) {
      return
    }
    animate(mot.current, { y: ['60%', '0%'], opacity: [0, 1], duration: 500, ease: 'outBack' })
    animate(createDrawable(trait.current), { draw: ['0 0', '0 1'], duration: 600, delay: 250, ease: 'outQuad' })
  }, [index])

  const { texte, couleur } = mots[index]

  return (
    <>
      <span className="sr-only">une lamma ?</span>
      {/*
        inline-grid : tous les mots sont posés dans la même case de la grille.
        Les mots invisibles réservent la largeur du plus large : la ligne garde toujours la même taille,
        et le « ? » (collé au mot, sans retour à la ligne possible) ne saute plus d'une ligne à l'autre.
      */}
      <span aria-hidden="true" className="inline-grid whitespace-nowrap">
        {mots.map((m) => (
          <span key={m.texte} className="invisible col-start-1 row-start-1">{m.texte}&nbsp;?</span>
        ))}
        <span className="col-start-1 row-start-1">
          <span className={`relative inline-block ${couleur}`}>
            <span ref={mot} className="inline-block">{texte}</span>
            {/* Le trait dessiné à la main sous le mot */}
            <svg viewBox="0 0 300 20" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-4 w-full">
              <path ref={trait} d="M3 14 C 60 4, 120 18, 180 9 S 270 6, 297 12" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
            </svg>
          </span>
          &nbsp;?
        </span>
      </span>
    </>
  )
}

export default MotQuiChange
