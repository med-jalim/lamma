import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

/*
  Liste déroulante de Lamma, qui remplace le <select> du navigateur.
  - label   : nom lu par les lecteurs d'écran (et affiché si afficherLabel)
  - valeur  : la valeur choisie
  - options : [{ valeur: 'publie', libelle: 'Publié' }, ...]
  - onChange(valeur) : appelé quand on choisit une option

  Clavier (comme un vrai <select>) :
  flèches pour se déplacer, Début / Fin pour aller au premier / dernier,
  Entrée pour choisir, Échap pour fermer.
*/
function ListeDeroulante({ label, valeur, options, onChange, afficherLabel = false }) {
  const [ouverte, setOuverte] = useState(false)
  const [active, setActive] = useState(0) // option mise en avant au clavier
  const conteneur = useRef(null)
  const liste = useRef(null)
  const id = useId()

  const choisie = options.find((option) => String(option.valeur) === String(valeur)) ?? options[0]

  // Fermer la liste quand on clique ailleurs sur la page
  useEffect(() => {
    function clicAilleurs(evenement) {
      if (!conteneur.current.contains(evenement.target)) {
        setOuverte(false)
      }
    }
    document.addEventListener('mousedown', clicAilleurs)
    return () => document.removeEventListener('mousedown', clicAilleurs)
  }, [])

  // L'option mise en avant reste visible quand la liste est longue (ex. les heures)
  useEffect(() => {
    if (ouverte) {
      liste.current?.children[active]?.scrollIntoView({ block: 'nearest' })
    }
  }, [ouverte, active])

  // À l'ouverture : on met en avant l'option choisie et on donne le focus à la liste
  function ouvrir() {
    setActive(Math.max(0, options.indexOf(choisie)))
    setOuverte(true)
    setTimeout(() => liste.current?.focus())
  }

  function choisir(option) {
    onChange(option.valeur)
    setOuverte(false)
    conteneur.current.querySelector('button').focus() // le focus revient sur le bouton
  }

  function clavier(evenement) {
    if (evenement.key === 'ArrowDown') {
      evenement.preventDefault()
      setActive(Math.min(active + 1, options.length - 1))
    } else if (evenement.key === 'ArrowUp') {
      evenement.preventDefault()
      setActive(Math.max(active - 1, 0))
    } else if (evenement.key === 'Home') {
      evenement.preventDefault()
      setActive(0)
    } else if (evenement.key === 'End') {
      evenement.preventDefault()
      setActive(options.length - 1)
    } else if (evenement.key === 'Enter' || evenement.key === ' ') {
      evenement.preventDefault()
      choisir(options[active])
    } else if (evenement.key === 'Escape') {
      evenement.stopPropagation() // Échap ferme seulement cette liste, pas la fenêtre qui la contient
      setOuverte(false)
      conteneur.current.querySelector('button').focus()
    } else if (evenement.key === 'Tab') {
      setOuverte(false)
    }
  }

  return (
    <div ref={conteneur} className="relative">
      {afficherLabel && <p id={`${id}-label`} className="mb-1.5 text-sm font-medium">{label}</p>}

      <button
        type="button"
        onClick={() => (ouverte ? setOuverte(false) : ouvrir())}
        onKeyDown={(evenement) => {
          if (evenement.key === 'ArrowDown') {
            evenement.preventDefault()
            ouvrir()
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={ouverte}
        aria-label={afficherLabel ? undefined : `${label} : ${choisie?.libelle}`} // ex. « Statut : Publié »
        aria-labelledby={afficherLabel ? `${id}-label` : undefined}
        className={`flex h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border-2 bg-creme px-4 text-left text-sm transition
          ${ouverte ? 'border-orange' : 'border-encre/10 hover:border-encre/25'}`}
      >
        <span className="truncate">{choisie?.libelle}</span>
        <ChevronDown size={18} className={`shrink-0 text-encre/50 transition-transform duration-200 ${ouverte ? 'rotate-180' : ''}`} />
      </button>

      {ouverte && (
        <ul
          ref={liste}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${id}-${active}`}
          onKeyDown={clavier}
          className="menu-ouvert absolute left-0 z-20 mt-2 max-h-72 min-w-full overflow-auto rounded-2xl border border-encre/10 bg-creme p-1.5 shadow-md shadow-encre/5 outline-none"
        >
          {options.map((option, index) => {
            const estChoisie = option === choisie
            return (
              <li
                key={option.valeur}
                id={`${id}-${index}`}
                role="option"
                aria-selected={estChoisie}
                onClick={() => choisir(option)}
                onMouseEnter={() => setActive(index)}
                className={`flex cursor-pointer items-center justify-between gap-6 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm
                  ${index === active ? 'bg-menthe-pale' : ''} ${estChoisie ? 'font-medium' : ''}`}
              >
                {option.libelle}
                {estChoisie && <Check size={16} className="text-menthe" />}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default ListeDeroulante
