/*
  Choix d'une heure en deux clics, sans liste à faire défiler :
  1. l'heure dans une grille de 24 cases (une ligne = une partie de la journée)
  2. les minutes : 00, 15, 30 ou 45
  - heure : « 19:30 »
  - onChange(nouvelleHeure)

  Clavier : flèches pour se déplacer dans la grille, Entrée pour choisir.
*/

// Les 4 lignes de la grille : chaque ligne contient 6 heures
const moments = [
  { nom: 'Nuit', heures: [0, 1, 2, 3, 4, 5] },
  { nom: 'Matin', heures: [6, 7, 8, 9, 10, 11] },
  { nom: 'Après-midi', heures: [12, 13, 14, 15, 16, 17] },
  { nom: 'Soir', heures: [18, 19, 20, 21, 22, 23] },
]

const deuxChiffres = (nombre) => String(nombre).padStart(2, '0')

function ChoixHeure({ heure, onChange }) {
  const [heures, minutes] = heure.split(':') // « 19:30 » → « 19 » et « 30 »

  // Les minutes proposées (+ celles déjà enregistrées si c'est autre chose, ex. 20:10)
  const listeMinutes = ['00', '15', '30', '45'].includes(minutes)
    ? ['00', '15', '30', '45']
    : ['00', '15', '30', '45', minutes].sort()

  // Flèches dans la grille : ±1 heure à gauche / droite, ±6 heures en haut / bas
  function clavier(evenement) {
    const deplacements = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -6, ArrowDown: 6 }
    const deplacement = deplacements[evenement.key]
    const actuelle = document.activeElement.dataset.heure
    if (!deplacement || actuelle === undefined) {
      return
    }
    evenement.preventDefault()
    evenement.currentTarget.querySelector(`[data-heure="${Number(actuelle) + deplacement}"]`)?.focus()
  }

  return (
    <div>
      {/* 1. L'heure */}
      <p className="mb-2 text-sm font-medium">Heure</p>
      <div role="group" aria-label="Heure" onKeyDown={clavier} className="space-y-1">
        {moments.map((moment) => (
          <div key={moment.nom} className="flex items-center gap-1">
            {/* Le nom de la ligne est caché sur téléphone : les heures gardent toute la largeur (cases assez grandes pour le doigt) */}
            <span className="hidden w-16 shrink-0 text-xs text-encre/50 sm:block">{moment.nom}</span>
            <div className="grid flex-1 grid-cols-6 gap-1">
              {moment.heures.map((h) => {
                const choisie = deuxChiffres(h) === heures
                return (
                  <button
                    key={h}
                    type="button"
                    data-heure={h}
                    onClick={() => onChange(`${deuxChiffres(h)}:${minutes}`)}
                    aria-pressed={choisie}
                    aria-label={`${h} heures`}
                    className={`h-11 cursor-pointer rounded-lg text-sm tabular-nums transition-colors sm:h-9
                      ${choisie ? 'bg-encre font-medium text-creme' : 'hover:bg-menthe-pale'}`}
                  >
                    {h}h
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {/* 2. Les minutes : un sélecteur en « segments » */}
      <p className="mb-2 mt-4 text-sm font-medium">Minutes</p>
      <div role="group" aria-label="Minutes" className="flex rounded-xl bg-encre/5 p-1">
        {listeMinutes.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => onChange(`${heures}:${m}`)}
            aria-pressed={m === minutes}
            className={`h-9 flex-1 cursor-pointer rounded-lg text-sm tabular-nums transition
              ${m === minutes ? 'bg-creme font-medium shadow-sm' : 'text-encre/60 hover:text-encre'}`}
          >
            :{m}
          </button>
        ))}
      </div>
    </div>
  )
}

export default ChoixHeure
