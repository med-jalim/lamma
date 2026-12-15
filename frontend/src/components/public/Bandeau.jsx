import { useRef } from 'react'
import { Link } from 'react-router-dom'
import Logo from '../Logo'
import { occasions } from '../../data/occasions'
import { usePauseHorsEcran } from '../../utils/defilement'

/*
  Un bandeau orange, légèrement penché (et plus large que l'écran, pour que ses coins penchés ne laissent pas de vide), où les occasions défilent toutes seules.
  La liste est écrite deux fois à la suite : quand la première a fini de passer (-50 %),
  la seconde est exactement à sa place, et l'animation recommence sans saut.
  Le survol l'arrête (pour cliquer), et elle s'arrête aussi hors de l'écran.
*/
function Bandeau() {
  const zone = useRef(null)
  usePauseHorsEcran(zone)

  return (
    <div ref={zone} className="relative -left-[5%] w-[110%] -rotate-2 overflow-hidden border-y-4 border-encre bg-orange py-4">
      <div className="defile flex w-max">
        {[0, 1].map((copie) => (
          // La seconde copie est masquée aux lecteurs d'écran et sautée au clavier (c'est un doublon)
          <ul key={copie} aria-hidden={copie === 1} className="flex shrink-0 items-center">
            {occasions.map((occasion) => (
              <li key={occasion.slug} className="flex items-center">
                <Link to={`/occasions/${occasion.slug}`} tabIndex={copie === 1 ? -1 : undefined}
                  className="whitespace-nowrap px-6 font-titre text-2xl text-encre hover:text-creme sm:text-3xl">
                  {occasion.titre}
                </Link>
                <Logo forme="symbole" alt="" className="h-7 brightness-0" />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
}

export default Bandeau
