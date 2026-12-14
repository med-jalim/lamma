import { useEffect, useRef } from 'react'

/*
  Choix de l'heure en deux colonnes, comme le sélecteur du navigateur :
  à gauche les heures (00 à 23), à droite les minutes (00, 05, 10 ... 55).
  - heure : « 19:30 »
  - onChange(nouvelleHeure)

  Clavier : flèches haut / bas dans une colonne, Entrée pour choisir.
*/

const deuxChiffres = (nombre) => String(nombre).padStart(2, '0')
const toutesLesHeures = Array.from({ length: 24 }, (_, i) => deuxChiffres(i)) // « 00 » ... « 23 »
const toutesLesMinutes = Array.from({ length: 12 }, (_, i) => deuxChiffres(i * 5)) // « 00 » ... « 55 »

// Une colonne qu'on fait défiler (heures ou minutes)
function Colonne({ titre, valeurs, choisie, onChoisir }) {
  const liste = useRef(null)

  // À l'ouverture, la valeur choisie est placée au milieu de la colonne
  useEffect(() => {
    const bouton = liste.current.querySelector('[aria-pressed="true"]')
    if (bouton) {
      liste.current.scrollTop = bouton.offsetTop - liste.current.clientHeight / 2 + bouton.clientHeight / 2
    }
  }, [])

  // Flèches haut / bas : on passe au bouton précédent / suivant
  function clavier(evenement) {
    const voisins = { ArrowUp: 'previousElementSibling', ArrowDown: 'nextElementSibling' }
    const voisin = voisins[evenement.key] && document.activeElement[voisins[evenement.key]]
    if (voisin) {
      evenement.preventDefault()
      voisin.focus()
    }
  }

  return (
    <div className="flex flex-col">
      <p className="pb-1 text-center text-xs text-encre/50">{titre}</p>
      <div ref={liste} role="group" aria-label={titre} onKeyDown={clavier}
        className="relative h-64 w-11 space-y-0.5 overflow-y-auto rounded-xl bg-encre/5 p-1 [scrollbar-width:none]">
        {valeurs.map((valeur) => (
          <button
            key={valeur}
            type="button"
            onClick={() => onChoisir(valeur)}
            aria-pressed={valeur === choisie}
            className={`h-8 w-full cursor-pointer rounded-lg text-sm tabular-nums transition-colors
              ${valeur === choisie ? 'bg-encre font-medium text-creme' : 'hover:bg-creme'}`}
          >
            {valeur}
          </button>
        ))}
      </div>
    </div>
  )
}

function ChoixHeure({ heure, onChange }) {
  const [heures, minutes] = heure.split(':') // « 19:30 » → « 19 » et « 30 »

  // Si les minutes enregistrées ne sont pas dans la liste (ex. 20:12), on les ajoute
  const listeMinutes = toutesLesMinutes.includes(minutes) ? toutesLesMinutes : [...toutesLesMinutes, minutes].sort()

  return (
    <div className="flex gap-1">
      <Colonne titre="h" valeurs={toutesLesHeures} choisie={heures} onChoisir={(h) => onChange(`${h}:${minutes}`)} />
      <Colonne titre="min" valeurs={listeMinutes} choisie={minutes} onChoisir={(m) => onChange(`${heures}:${m}`)} />
    </div>
  )
}

export default ChoixHeure
