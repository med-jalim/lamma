import IconeDepense from './IconeDepense'
import { argent } from '../../utils/argent'

/*
  BUD-05 : le prévu et le réel, en barres horizontales (pas de bibliothèque de graphiques :
  une barre est un simple <div> dont la largeur est un pourcentage).
  - En haut : le prévu et le réel l'un sous l'autre, sur la même échelle
  - En dessous : le réel, catégorie par catégorie, avec la part de chacune dans le total
*/
function GraphiqueBudget({ budget }) {
  const { total, budget_prevu: prevu, par_categorie: categories, devise } = budget

  // L'échelle : la plus grande des deux valeurs occupe toute la largeur
  const maximum = Math.max(total, prevu ?? 0)
  const largeur = (valeur) => `${maximum > 0 ? (valeur / maximum) * 100 : 0}%`
  const depasse = prevu !== null && total > prevu

  return (
    <section aria-labelledby="titre-graphique" className="rounded-3xl bg-creme p-5 sm:p-6">
      <h3 id="titre-graphique" className="font-titre text-lg">Prévu et réel</h3>

      {prevu !== null && (
        <dl className="mt-4 space-y-3">
          <div>
            <div className="flex justify-between gap-3 text-sm"><dt className="text-encre/60">Prévu</dt><dd className="tabular-nums">{argent(prevu, devise)}</dd></div>
            <div className="mt-1.5 h-3 rounded-full bg-encre/5"><div className="h-3 rounded-full bg-menthe/40" style={{ width: largeur(prevu) }} /></div>
          </div>
          <div>
            <div className="flex justify-between gap-3 text-sm"><dt className="text-encre/60">Dépensé</dt><dd className={`tabular-nums ${depasse ? 'font-medium text-grenade' : ''}`}>{argent(total, devise)}</dd></div>
            <div className="mt-1.5 h-3 rounded-full bg-encre/5"><div className={`h-3 rounded-full ${depasse ? 'bg-grenade' : 'bg-orange'}`} style={{ width: largeur(total) }} /></div>
          </div>
        </dl>
      )}

      {/* Le réel par catégorie */}
      {categories.length > 0 ? (
        <ul className={`space-y-3 ${prevu !== null ? 'mt-6 border-t border-encre/10 pt-5' : 'mt-4'}`}>
          {categories.map(({ categorie, montant }) => {
            const pourcentage = total > 0 ? Math.round((montant / total) * 100) : 0
            return (
              <li key={categorie.id}>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-menthe"><IconeDepense nom={categorie.icone} taille={16} /></span>
                  <span className="min-w-0 flex-1 truncate">{categorie.libelle}</span>
                  <span className="tabular-nums text-encre/50">{pourcentage} %</span>
                  <span className="w-24 text-right tabular-nums">{argent(montant, devise)}</span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-encre/5">
                  <div className="h-2 rounded-full bg-menthe" style={{ width: `${pourcentage}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-encre/60">Le détail par catégorie s'affichera dès la première dépense.</p>
      )}
    </section>
  )
}

export default GraphiqueBudget
