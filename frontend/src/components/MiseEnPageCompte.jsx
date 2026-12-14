import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { animate, stagger } from 'animejs'
import Logo from './Logo'
import { mouvementReduit } from '../utils/mouvement'

/*
  Colonne du formulaire des pages de compte (le panneau est dans ZoneCompte).
  - titre et sousTitre : en-tête du formulaire
  À l'arrivée sur la page, le titre, le texte et le formulaire montent l'un après l'autre.
*/
function MiseEnPageCompte({ titre, sousTitre, children }) {
  const contenu = useRef(null)

  useLayoutEffect(() => {
    if (mouvementReduit()) {
      return
    }
    const animation = animate(contenu.current.children, {
      y: [28, 0],
      opacity: [0, 1],
      duration: 800,
      delay: stagger(80, { start: 200 }),
      ease: 'outExpo',
    })
    return () => animation.pause()
  }, [])

  return (
    <main className="flex min-h-[calc(100vh-1.5rem)] flex-col px-4 py-6 sm:px-10 lg:px-16">
      <Link to="/" className="w-fit" aria-label="Lamma, accueil">
        <Logo forme="horizontal" className="h-8" />
      </Link>

      <div ref={contenu} className="my-auto w-full max-w-md py-10">
        <h1 className="font-titre text-4xl leading-tight sm:text-5xl">{titre}</h1>
        {sousTitre && <p className="mt-3 text-encre/70">{sousTitre}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </main>
  )
}

export default MiseEnPageCompte
