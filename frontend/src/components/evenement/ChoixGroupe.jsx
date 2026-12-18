import { Link } from 'react-router-dom'
import ListeDeroulante from '../ListeDeroulante'
import { Bloc, ZoneChargement } from '../Squelettes'

/*
  EVT-02 : choisir le groupe à qui l'événement est réservé.
  - groupes : null pendant le chargement, sinon [{ id, nom }, ...]
  - valeur  : l'id du groupe choisi ('' = pas encore choisi)
*/
function ChoixGroupe({ groupes, valeur, onChange, erreur }) {
  if (groupes === null) {
    return <ZoneChargement><Bloc className="h-11 w-full rounded-xl" /></ZoneChargement>
  }

  if (groupes.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-encre/15 p-5 text-center">
        <p className="font-medium">Vous n'avez pas encore de groupe</p>
        <p className="mt-1 text-pretty text-sm text-encre/60">Créez-le dans un nouvel onglet : il apparaîtra ici à votre retour.</p>
        {/* Nouvel onglet du navigateur : la saisie de l'événement n'est pas perdue */}
        <Link to="/groupes" target="_blank" className="mt-3 inline-block text-sm font-medium text-menthe hover:underline">Créer un groupe</Link>
        {erreur && <p className="apparaitre mt-3 text-sm text-grenade">{erreur}</p>}
      </div>
    )
  }

  const options = [
    { valeur: '', libelle: 'Choisir un groupe' },
    ...groupes.map((groupe) => ({ valeur: groupe.id, libelle: groupe.nom })),
  ]

  return (
    <div>
      <ListeDeroulante label="Quel groupe ?" afficherLabel valeur={valeur} options={options} onChange={onChange} />
      {erreur
        ? <p role="alert" className="apparaitre mt-1.5 text-sm text-grenade">{erreur}</p>
        : <p className="mt-1.5 text-sm text-encre/60">Les membres sont prévenus dès que vous publiez.</p>}
    </div>
  )
}

export default ChoixGroupe
