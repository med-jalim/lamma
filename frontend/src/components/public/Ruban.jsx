import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'

/*
  Un ruban de cartes qui défile de côté, facile à utiliser partout :
  - deux flèches pour avancer ou reculer d'une carte (désactivées au début et à la fin) ;
  - à la souris, on peut attraper le ruban et le faire glisser ;
  - au doigt et au pavé tactile, le défilement normal marche, et les cartes s'aimantent (snap) ;
  - une jauge orange montre où l'on en est, à la place de la barre de défilement.
  children : les cartes, chacune dans un <li>.
*/
function Ruban({ children, libelle }) {
  const ruban = useRef(null)
  const jauge = useRef(null)
  const glisse = useRef(null) // pendant un glisser à la souris : { x de départ, défilement de départ, a bougé ? }
  const [position, setPosition] = useState({ debut: true, fin: false, part: 0, largeur: 1 })

  // Mesure où en est le ruban : sert aux flèches et à la jauge
  function mesurer() {
    const { scrollLeft, scrollWidth, clientWidth } = ruban.current
    const reste = scrollWidth - clientWidth
    setPosition({
      debut: scrollLeft < 8,
      fin: scrollLeft > reste - 8,
      part: reste > 0 ? scrollLeft / reste : 0, // de 0 (début) à 1 (fin)
      largeur: clientWidth / scrollWidth, // la part visible du ruban
    })
  }

  // On mesure au départ et quand la fenêtre change de taille
  useEffect(() => {
    mesurer()
    window.addEventListener('resize', mesurer)
    return () => window.removeEventListener('resize', mesurer)
  }, [])

  // La jauge suit la position : sa largeur = la part visible, puis on la décale (transform, sans recalcul de la page)
  // translateX en % se compte en largeurs de la jauge elle-même, d'où la division par la part visible
  useEffect(() => {
    const decalage = position.part * ((1 - position.largeur) / position.largeur) * 100
    jauge.current.style.width = `${position.largeur * 100}%`
    jauge.current.style.transform = `translateX(${decalage}%)`
  }, [position])

  // Une flèche : on avance (ou recule) de la largeur d'une carte
  function avancer(sens) {
    const carte = ruban.current.querySelector('li')
    ruban.current.scrollBy({ left: sens * (carte.offsetWidth + 20), behavior: 'smooth' }) // 20 px : l'espace entre deux cartes (gap-5)
  }

  // Glisser à la souris (le doigt utilise déjà le défilement normal)
  function quandAppui(evenement) {
    if (evenement.pointerType !== 'mouse') {
      return
    }
    glisse.current = { x: evenement.clientX, depart: ruban.current.scrollLeft, aBouge: false }
    ruban.current.classList.add('en-glisse') // coupe l'aimantation pendant le glisser (voir index.css)
  }
  function quandBouge(evenement) {
    if (!glisse.current) {
      return
    }
    const ecart = evenement.clientX - glisse.current.x
    if (Math.abs(ecart) > 5) {
      glisse.current.aBouge = true
    }
    ruban.current.scrollLeft = glisse.current.depart - ecart
  }
  function quandRelache() {
    ruban.current.classList.remove('en-glisse')
    // On garde l'information « a bougé » un instant, pour ignorer le clic qui suit un glisser
    setTimeout(() => { glisse.current = null }, 0)
  }
  // Après un glisser, le clic ne doit pas ouvrir la carte
  function quandClic(evenement) {
    if (glisse.current?.aBouge) {
      evenement.preventDefault()
    }
  }

  const boutonFleche = 'grid size-12 cursor-pointer place-items-center rounded-full bg-encre text-creme transition hover:bg-orange hover:text-encre active:scale-95 disabled:cursor-default disabled:bg-encre/10 disabled:text-encre/30'

  return (
    <div>
      <ul ref={ruban} aria-label={libelle} onScroll={mesurer}
        onPointerDown={quandAppui} onPointerMove={quandBouge} onPointerUp={quandRelache} onPointerLeave={quandRelache} onClickCapture={quandClic}
        onDragStart={(evenement) => evenement.preventDefault()}
        className="ruban sans-barre flex cursor-grab snap-x snap-mandatory gap-5 overflow-x-auto py-6 select-none active:cursor-grabbing">
        {children}
      </ul>

      {/* Les flèches et la jauge */}
      <div className="mx-auto mt-6 flex max-w-7xl items-center gap-4 px-4 sm:px-6">
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-encre/10" aria-hidden="true">
          <div ref={jauge} className="absolute inset-y-0 left-0 rounded-full bg-orange" />
        </div>
        <button type="button" onClick={() => avancer(-1)} disabled={position.debut} aria-label="Cartes précédentes" className={boutonFleche}>
          <ArrowLeft size={20} />
        </button>
        <button type="button" onClick={() => avancer(1)} disabled={position.fin} aria-label="Cartes suivantes" className={boutonFleche}>
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  )
}

export default Ruban
