import { Check } from 'lucide-react'

/*
  Barre des étapes de l'assistant : « 1 L'essentiel — 2 Quand — ... ».
  - etapes : la liste des titres
  - actuelle : le numéro de l'étape affichée (à partir de 0)
  - accessible(index) : vrai si on peut cliquer pour aller à cette étape
  - allerA(index)
*/
function Progression({ etapes, actuelle, accessible, allerA }) {
  return (
    <nav aria-label="Étapes">
      {/* Petit écran : « Étape 2 sur 5 » et une barre.
          Sur grand écran la phrase est cachée à l'œil (sr-only) mais lue par les lecteurs d'écran (aria-live). */}
      <p aria-live="polite" className="text-sm text-encre/60 sm:sr-only">
        Étape {actuelle + 1} sur {etapes.length} · <span className="font-medium text-encre">{etapes[actuelle]}</span>
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-encre/10 sm:hidden">
        <div className="h-full rounded-full bg-orange transition-[width] duration-500" style={{ width: `${((actuelle + 1) / etapes.length) * 100}%` }} />
      </div>

      {/* Grand écran : toutes les étapes */}
      <ol className="hidden items-center gap-2 sm:flex">
        {etapes.map((titre, index) => {
          const faite = index < actuelle
          const enCours = index === actuelle
          return (
            <li key={titre} className="flex flex-1 items-center gap-2 last:flex-none">
              <button
                type="button"
                onClick={() => allerA(index)}
                disabled={!accessible(index)}
                aria-current={enCours ? 'step' : undefined}
                className="flex cursor-pointer items-center gap-2 rounded-full py-1 pr-2 text-sm whitespace-nowrap disabled:cursor-default"
              >
                <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-medium transition-colors duration-300
                  ${enCours ? 'bg-orange text-encre' : faite ? 'bg-menthe text-creme' : 'bg-encre/10 text-encre/50'}`}>
                  {faite ? <Check size={14} /> : index + 1}
                </span>
                <span className={enCours ? 'font-medium' : 'text-encre/60'}>{titre}</span>
              </button>
              {/* Trait entre deux étapes */}
              {index < etapes.length - 1 && (
                <span className={`h-0.5 flex-1 rounded-full transition-colors duration-300 ${faite ? 'bg-menthe' : 'bg-encre/10'}`} />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export default Progression
