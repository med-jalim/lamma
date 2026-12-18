import { useEffect, useRef, useState } from 'react'
import { Ellipsis } from 'lucide-react'

/*
  Le bouton « … » : les actions rares de l'organisateur (dupliquer, annuler...).
  - actions : [{ libelle, Icone, action, danger }] ; danger : l'action s'affiche en rouge
  Le menu se ferme après un choix, avec Échap, ou si on clique ailleurs.
*/
function MenuActions({ actions }) {
  const [ouvert, setOuvert] = useState(false)
  const conteneur = useRef(null)
  const bouton = useRef(null)

  useEffect(() => {
    function clicAilleurs(evenement) {
      if (!conteneur.current.contains(evenement.target)) {
        setOuvert(false)
      }
    }
    document.addEventListener('mousedown', clicAilleurs)
    return () => document.removeEventListener('mousedown', clicAilleurs)
  }, [])

  function clavier(evenement) {
    if (evenement.key === 'Escape') {
      setOuvert(false)
      bouton.current.focus()
    }
  }

  return (
    <div ref={conteneur} onKeyDown={clavier} className="relative">
      <button ref={bouton} type="button" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert} aria-label="Plus d'actions"
        className={`grid size-12 cursor-pointer place-items-center rounded-xl border-2 ${ouvert ? 'border-orange' : 'border-encre/10 hover:border-encre/30'}`}>
        <Ellipsis size={20} aria-hidden="true" />
      </button>

      {ouvert && (
        <ul className="menu-ouvert absolute right-0 z-20 mt-2 w-64 rounded-2xl border border-encre/10 bg-creme p-1.5 shadow-md shadow-encre/5">
          {actions.map(({ libelle, Icone, action, danger }) => (
            <li key={libelle}>
              <button type="button" onClick={() => { setOuvert(false); action() }}
                className={`flex h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-sm font-medium
                  ${danger ? 'text-grenade hover:bg-grenade/10' : 'hover:bg-menthe-pale'}`}>
                <Icone size={18} aria-hidden="true" /> {libelle}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default MenuActions
