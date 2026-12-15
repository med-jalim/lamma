import { useRef } from 'react'
import { urlPhoto } from '../../utils/photos'
import { useApparition } from '../../utils/defilement'

// Les largeurs proposées au navigateur : il choisit la plus petite qui suffit à l'écran
const largeurs = [480, 800, 1200, 1600]

/*
  Une photo des pages publiques.
  - photo : une entrée de utils/photos.js
  - ratio : [largeur, hauteur], ex. [4, 3] ; la place est réservée avant le chargement (pas de saut de page)
  - tailles : l'attribut sizes, ex. '(min-width: 1024px) 50vw, 100vw'
  - prioritaire : vrai pour la grande photo du haut (chargée tout de suite) ; les autres attendent d'être proches de l'écran
  - developpe : la photo « se développe » (floue puis nette) quand elle arrive à l'écran
*/
function Photo({ photo, ratio = [4, 3], tailles = '100vw', prioritaire = false, developpe = false, className = '' }) {
  const image = useRef(null)
  useApparition(image, developpe)

  const [rl, rh] = ratio
  const hauteur = (largeur) => Math.round((largeur * rh) / rl)

  return (
    <img
      ref={image}
      src={urlPhoto(photo, 1200, hauteur(1200))}
      srcSet={largeurs.map((l) => `${urlPhoto(photo, l, hauteur(l))} ${l}w`).join(', ')}
      sizes={tailles}
      width={1200}
      height={hauteur(1200)}
      alt={photo.alt}
      loading={prioritaire ? 'eager' : 'lazy'}
      fetchPriority={prioritaire ? 'high' : 'auto'}
      decoding="async"
      className={`h-full w-full bg-encre/10 object-cover ${developpe ? 'photo-developpe' : ''} ${className}`}
    />
  )
}

export default Photo
