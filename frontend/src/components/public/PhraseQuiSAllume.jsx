import { useCallback, useRef, useState } from 'react'
import { useProgressionDefilement } from '../../utils/defilement'

/*
  Le « moment signature » de l'accueil : une phrase dont les mots s'allument un à un,
  au rythme du défilement (comme si on la lisait). Remonter la page les éteint à nouveau.
  Avec le mouvement réduit, toute la phrase est allumée tout de suite.
  Les mots entre * * sont mis en couleur, ex. « une *lamma* réussie ».
*/
function PhraseQuiSAllume({ texte }) {
  const bloc = useRef(null)
  const mots = texte.split(' ')
  const [allumes, setAllumes] = useState(0)

  // useCallback : la même fonction à chaque affichage, sinon le suivi du défilement redémarrerait
  const quandChange = useCallback((progression) => {
    setAllumes(Math.round(progression * mots.length))
  }, [mots.length])
  useProgressionDefilement(bloc, quandChange)

  return (
    <p ref={bloc} className="font-titre text-4xl leading-[1.15] sm:text-5xl lg:text-6xl">
      {mots.map((mot, index) => {
        const enCouleur = mot.startsWith('*')
        const allume = index < allumes
        const couleur = enCouleur ? 'text-orange' : 'text-creme'
        return (
          <span key={index} className={`transition-opacity duration-300 ${couleur} ${allume ? 'opacity-100' : 'opacity-20'}`}>
            {mot.replaceAll('*', '')}{' '}
          </span>
        )
      })}
    </p>
  )
}

export default PhraseQuiSAllume
