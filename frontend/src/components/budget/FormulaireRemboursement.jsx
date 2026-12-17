import { useState } from 'react'
import { erreursDesChamps } from '../../api/erreurs'
import Champ from '../Champ'
import Bouton from '../Bouton'
import ChoixDateHeure from '../ChoixDateHeure'
import ListeDeroulante from '../ListeDeroulante'
import { aujourdhui, lireMontant } from '../../utils/argent'

/*
  BUD-04 : déclarer un remboursement fait en dehors de Lamma (espèces, virement).
  - proposition : { payeur_id, beneficiaire_id, montant } quand on clique « C'est réglé » sur une ligne
    de « Qui rembourse qui » (le formulaire est alors déjà rempli), sinon null
*/
function FormulaireRemboursement({ proposition, budget, onEnregistrer, onAnnuler }) {
  const autre = budget.participants.find((personne) => personne.id !== budget.moi)
  const [champs, setChamps] = useState({
    payeur_id: proposition?.payeur_id ?? budget.moi,
    beneficiaire_id: proposition?.beneficiaire_id ?? autre?.id ?? '',
    montant: proposition ? String(proposition.montant).replace('.', ',') : '',
    date_remboursement: aujourdhui(),
  })
  const [erreurs, setErreurs] = useState({})
  const [enCours, setEnCours] = useState(false)

  function changer(nom, valeur) {
    setChamps((avant) => ({ ...avant, [nom]: valeur }))
  }

  async function envoyer(evenement) {
    evenement.preventDefault()
    if (champs.payeur_id === champs.beneficiaire_id) {
      setErreurs({ beneficiaire_id: 'On ne se rembourse pas soi-même.' })
      return
    }
    if (!(lireMontant(champs.montant) > 0)) {
      setErreurs({ montant: 'Indiquez un montant, par exemple 150 ou 49,90.' })
      return
    }
    setEnCours(true)
    try {
      await onEnregistrer(champs)
    } catch (erreur) {
      setErreurs(erreursDesChamps(erreur))
      setEnCours(false)
    }
  }

  const options = budget.participants.map((personne) => ({
    valeur: personne.id,
    libelle: personne.id === budget.moi ? `Moi (${personne.prenom})` : `${personne.prenom} ${personne.nom}`,
  }))

  return (
    <form onSubmit={envoyer} noValidate className="space-y-4">
      <p className="text-pretty text-sm text-encre/70">
        Lamma ne fait pas passer l'argent : réglez-vous en espèces ou par virement, puis notez-le ici pour mettre les soldes à jour.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <ListeDeroulante label="Qui a remboursé ?" afficherLabel valeur={champs.payeur_id} options={options}
          onChange={(valeur) => changer('payeur_id', valeur)} />
        <div>
          <ListeDeroulante label="À qui ?" afficherLabel valeur={champs.beneficiaire_id} options={options}
            onChange={(valeur) => changer('beneficiaire_id', valeur)} />
          {erreurs.beneficiaire_id && <p className="apparaitre mt-1.5 text-sm text-grenade">{erreurs.beneficiaire_id}</p>}
        </div>
      </div>
      {erreurs.payeur_id && <p className="apparaitre text-sm text-grenade">{erreurs.payeur_id}</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Champ label={`Montant (${budget.devise})`} name="montant-remboursement" inputMode="decimal" value={champs.montant}
          placeholder="0" className="tabular-nums" onChange={(e) => changer('montant', e.target.value)} erreur={erreurs.montant} />
        <ChoixDateHeure label="Date" name="date_remboursement" sansHeure aDroite
          valeur={champs.date_remboursement} onChange={(valeur) => changer('date_remboursement', valeur || aujourdhui())} />
      </div>

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Bouton type="button" variante="secondaire" pleineLargeur={false} onClick={onAnnuler}>Annuler</Bouton>
        <Bouton enCours={enCours} pleineLargeur={false}>Enregistrer le remboursement</Bouton>
      </div>
    </form>
  )
}

export default FormulaireRemboursement
