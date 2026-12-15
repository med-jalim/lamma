import { useEffect } from 'react'
import { mouvementReduit } from './mouvement'

/*
  Ajoute la classe « visible » à un élément la première fois qu'il arrive à l'écran.
  Le CSS (index.css) décrit ce qui change alors, par exemple une photo qui devient nette.
*/
export function useApparition(ref, actif = true) {
  useEffect(() => {
    const element = ref.current
    if (!actif || !element) {
      return
    }
    if (mouvementReduit()) {
      element.classList.add('visible')
      return
    }
    const observateur = new IntersectionObserver(([entree]) => {
      if (entree.isIntersecting) {
        element.classList.add('visible')
        observateur.disconnect() // une seule fois
      }
    }, { threshold: 0.15 })
    observateur.observe(element)
    return () => observateur.disconnect()
  }, [ref, actif])
}

/*
  Suit le défilement : appelle quandChange(progression) avec un nombre de 0 à 1,
  0 quand le haut de l'élément arrive en bas de l'écran, 1 quand son bas atteint le milieu de l'écran.
  Sert aux effets « liés au défilement » (mots qui s'allument, ligne qui se remplit).
  Avec le mouvement réduit, on donne directement 1 : tout est affiché.
*/
export function useProgressionDefilement(ref, quandChange) {
  useEffect(() => {
    if (mouvementReduit()) {
      quandChange(1)
      return
    }
    let enAttente = false
    function mesurer() {
      enAttente = false
      const zone = ref.current?.getBoundingClientRect()
      if (!zone) {
        return
      }
      const parcours = zone.height + window.innerHeight / 2
      const fait = window.innerHeight - zone.top
      quandChange(Math.min(1, Math.max(0, fait / parcours)))
    }
    // requestAnimationFrame : au plus une mesure par image, même si on défile vite
    function auDefilement() {
      if (!enAttente) {
        enAttente = true
        requestAnimationFrame(mesurer)
      }
    }
    mesurer()
    window.addEventListener('scroll', auDefilement, { passive: true })
    window.addEventListener('resize', auDefilement)
    return () => {
      window.removeEventListener('scroll', auDefilement)
      window.removeEventListener('resize', auDefilement)
    }
  }, [ref, quandChange])
}

/*
  Met en pause les animations qui tournent en boucle (bandeau, bulles) quand leur zone sort de l'écran :
  on ajoute la classe « hors-ecran », et le CSS (index.css) arrête alors les animations à l'intérieur.
*/
export function usePauseHorsEcran(ref) {
  useEffect(() => {
    const element = ref.current
    const observateur = new IntersectionObserver(([entree]) => {
      element.classList.toggle('hors-ecran', !entree.isIntersecting)
    })
    observateur.observe(element)
    return () => observateur.disconnect()
  }, [ref])
}
