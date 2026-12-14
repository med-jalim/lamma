import { Minus, Plus } from 'lucide-react'

/*
  Choisir un nombre avec deux boutons − et + (on peut aussi taper le nombre).
  - label, valeur, min, max
  - onChange(nouveauNombre)
*/
function ChoixNombre({ label, valeur, min = 0, max = 100, onChange, erreur }) {
  const nombre = Number(valeur) || 0

  // On garde toujours le nombre entre min et max
  function changer(nouveau) {
    onChange(Math.min(max, Math.max(min, nouveau)))
  }

  const classesBouton = 'grid h-11 w-11 cursor-pointer place-items-center rounded-xl bg-encre/5 transition hover:bg-encre/10 disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => changer(nombre - 1)} disabled={nombre <= min} className={classesBouton} aria-label={`${label} : moins`}>
          <Minus size={18} />
        </button>
        <input
          type="number" min={min} max={max} value={nombre} aria-label={label}
          onChange={(evenement) => changer(Number(evenement.target.value))}
          className="h-11 w-20 rounded-xl border-2 border-encre/10 bg-creme text-center text-lg font-medium tabular-nums outline-none focus:border-orange"
        />
        <button type="button" onClick={() => changer(nombre + 1)} disabled={nombre >= max} className={classesBouton} aria-label={`${label} : plus`}>
          <Plus size={18} />
        </button>
      </div>
      {erreur && <p className="mt-1.5 text-sm text-grenade">{erreur}</p>}
    </div>
  )
}

export default ChoixNombre
