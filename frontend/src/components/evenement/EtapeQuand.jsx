import ChoixDateHeure from '../ChoixDateHeure'
import EnTeteEtape from './EnTeteEtape'
import { ajouterHeures, dateLongue } from '../../utils/dates'

// Raccourcis de durée : un clic remplit la date de fin à partir du début
const durees = [1, 2, 3, 5]

// Étape 2 : la date de début et la date de fin
function EtapeQuand({ formulaire, changer, erreurs, creation }) {
  return (
    <>
      <EnTeteEtape question="C'est quand ?" aide="Pas encore sûr ? Laissez vide : vous pourrez compléter avant de publier." />

      <div className="space-y-6">
        <div className="grid gap-5 sm:grid-cols-2">
          {/* En création, les jours passés sont grisés. La fin ne peut pas être avant le jour du début. */}
          <ChoixDateHeure label="Début" name="date_debut" valeur={formulaire.date_debut}
            sansPasse={creation} heureParDefaut="19:00"
            onChange={(valeur) => changer('date_debut', valeur)} erreur={erreurs.date_debut} />
          <ChoixDateHeure label="Fin" name="date_fin" valeur={formulaire.date_fin}
            min={formulaire.date_debut.slice(0, 10)} heureParDefaut="23:00" aDroite
            onChange={(valeur) => changer('date_fin', valeur)} erreur={erreurs.date_fin} />
        </div>

        {/* Les raccourcis n'apparaissent qu'une fois le début choisi */}
        {formulaire.date_debut && (
          <div>
            <p className="mb-2 text-sm font-medium">Durée</p>
            <div className="flex flex-wrap gap-2">
              {durees.map((heures) => {
                const fin = ajouterHeures(formulaire.date_debut, heures)
                return (
                  <button key={heures} type="button" onClick={() => changer('date_fin', fin)}
                    className={`cursor-pointer rounded-full border-2 px-4 py-2 text-sm transition
                      ${formulaire.date_fin === fin ? 'border-encre bg-encre text-creme' : 'border-encre/10 hover:border-encre/30'}`}>
                    {heures} h
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Résumé en toutes lettres, pour éviter les erreurs de date */}
        {formulaire.date_debut && (
          <p className="rounded-2xl bg-menthe-pale px-4 py-3 text-sm">
            Le <strong>{dateLongue(formulaire.date_debut)}</strong>
            {formulaire.date_fin && <>, jusqu'au <strong>{dateLongue(formulaire.date_fin)}</strong></>}
          </p>
        )}
      </div>
    </>
  )
}

export default EtapeQuand
