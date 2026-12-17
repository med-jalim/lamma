import { useState } from 'react'
import { erreursDesChamps } from '../../api/erreurs'
import Champ from '../Champ'
import Bouton from '../Bouton'
import ListeDeroulante from '../ListeDeroulante'

const devises = [
  { valeur: 'MAD', libelle: 'Dirham (MAD)' },
  { valeur: 'EUR', libelle: 'Euro (EUR)' },
  { valeur: 'USD', libelle: 'Dollar (USD)' },
]

// BUD-01 : le budget prévu et la devise de l'événement (organisateurs)
function FormulairePrevision({ budget, onEnregistrer, onAnnuler }) {
  const [montant, setMontant] = useState(budget.budget_prevu !== null ? String(budget.budget_prevu).replace('.', ',') : '')
  const [devise, setDevise] = useState(budget.devise)
  const [erreurs, setErreurs] = useState({})
  const [enCours, setEnCours] = useState(false)

  async function envoyer(evenement) {
    evenement.preventDefault()
    setEnCours(true)
    try {
      // Un champ vide = pas de budget prévu (null)
      await onEnregistrer({ budget_prevu: montant.trim() === '' ? null : montant, devise })
    } catch (erreur) {
      setErreurs(erreursDesChamps(erreur))
      setEnCours(false)
    }
  }

  return (
    <form onSubmit={envoyer} noValidate className="space-y-4">
      <Champ label="Budget prévu" name="budget_prevu" inputMode="decimal" value={montant} placeholder="Ex. : 2000"
        className="tabular-nums" aide="Laissez vide si vous n'avez pas fixé de budget."
        onChange={(e) => setMontant(e.target.value)} erreur={erreurs.budget_prevu} />
      <ListeDeroulante label="Devise" afficherLabel valeur={devise} options={devises} onChange={setDevise} />

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Bouton type="button" variante="secondaire" pleineLargeur={false} onClick={onAnnuler}>Annuler</Bouton>
        <Bouton enCours={enCours} pleineLargeur={false}>Enregistrer</Bouton>
      </div>
    </form>
  )
}

export default FormulairePrevision
