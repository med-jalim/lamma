import { Pencil } from 'lucide-react'
import EnTeteEtape from './EnTeteEtape'
import { dateLongue } from '../../utils/dates'

// Une ligne du récapitulatif, avec un bouton pour revenir à l'étape concernée
function Ligne({ titre, children, etape, allerA }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-encre/10 py-4 last:border-0">
      <div>
        <p className="text-sm text-encre/50">{titre}</p>
        <div className="mt-0.5">{children}</div>
      </div>
      <button type="button" onClick={() => allerA(etape)}
        className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-menthe hover:bg-menthe-pale">
        <Pencil size={14} /> Modifier
      </button>
    </div>
  )
}

// Étape 5 : tout relire avant d'enregistrer
function EtapeRecapitulatif({ formulaire, categories, groupes, allerA }) {
  const categorie = categories.find((c) => String(c.id) === String(formulaire.categorie_id))
  const groupe = groupes?.find((g) => g.id === formulaire.groupe_id)
  const visibilites = { prive: 'Privé', lien: 'Sur lien', groupe: `Réservé à « ${groupe?.nom} »` }

  // Ce qu'il faudra compléter pour publier (même règle que l'API : O4)
  const manquant = []
  if (!formulaire.date_debut) manquant.push('la date de début')
  if (!formulaire.date_fin) manquant.push('la date de fin')
  if (!formulaire.lieu_nom) manquant.push('le lieu')

  return (
    <>
      <EnTeteEtape question="Tout est bon ?" aide="L'événement est enregistré en brouillon : personne ne le voit avant que vous le publiiez." />

      <div>
        <Ligne titre="Événement" etape={0} allerA={allerA}>
          <p className="font-medium">{formulaire.titre}</p>
          <p className="text-sm text-encre/60">{categorie?.libelle}</p>
        </Ligne>
        <Ligne titre="Quand" etape={1} allerA={allerA}>
          {formulaire.date_debut ? dateLongue(formulaire.date_debut) : <span className="text-encre/50">À définir</span>}
        </Ligne>
        <Ligne titre="Où" etape={2} allerA={allerA}>
          {formulaire.lieu_nom || <span className="text-encre/50">À définir</span>}
          {formulaire.lieu_adresse && <p className="text-sm text-encre/60">{formulaire.lieu_adresse}</p>}
        </Ligne>
        <Ligne titre="Invités" etape={3} allerA={allerA}>
          {visibilites[formulaire.visibilite]}
          {' · '}{formulaire.capacite ? `${formulaire.capacite} places` : 'sans limite de places'}
          {' · '}{formulaire.max_accompagnants} accompagnant(s) par invité
        </Ligne>
      </div>

      {manquant.length > 0 && (
        <p className="mt-6 rounded-2xl bg-orange/10 px-4 py-3 text-sm">
          Pour publier plus tard, il faudra ajouter : <strong>{manquant.join(', ')}</strong>.
        </p>
      )}
    </>
  )
}

export default EtapeRecapitulatif
