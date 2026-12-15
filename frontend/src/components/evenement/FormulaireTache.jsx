import { useState } from 'react'
import { erreursDesChamps } from '../../api/erreurs'
import Champ from '../Champ'
import Bouton from '../Bouton'
import ChoixDateHeure from '../ChoixDateHeure'
import ListeDeroulante from '../ListeDeroulante'
import { enOptions, priorites } from '../../utils/taches'

/*
  TAC-01 : le formulaire pour créer ou modifier une tâche (organisateurs).
  - tache : la tâche à modifier, ou null pour une nouvelle
  - personnes : à qui on peut confier la tâche (renvoyé par l'API)
  - onEnregistrer(champs) : envoie au serveur ; en cas d'erreur 422, on affiche les messages sous les champs
*/
function FormulaireTache({ tache, personnes, onEnregistrer, onAnnuler }) {
  const [champs, setChamps] = useState({
    titre: tache?.titre ?? '',
    description: tache?.description ?? '',
    echeance: tache?.echeance ?? '',
    priorite: tache?.priorite ?? 'normale',
    responsable_id: tache?.responsable?.id ?? '', // '' = tâche libre
  })
  const [erreurs, setErreurs] = useState({})
  const [enCours, setEnCours] = useState(false)

  function changer(nom, valeur) {
    setChamps((avant) => ({ ...avant, [nom]: valeur }))
  }

  async function envoyer(evenement) {
    evenement.preventDefault()
    if (champs.titre.trim() === '') {
      setErreurs({ titre: 'Donnez un titre à la tâche.' })
      return
    }
    setEnCours(true)
    try {
      // Les champs vides deviennent null pour Laravel (pas d'échéance, pas de responsable)
      await onEnregistrer({
        ...champs,
        description: champs.description || null,
        echeance: champs.echeance || null,
        responsable_id: champs.responsable_id || null,
      })
    } catch (erreur) {
      setErreurs(erreursDesChamps(erreur))
      setEnCours(false)
    }
  }

  // Les personnes pour la liste déroulante, avec en premier le choix « tâche libre »
  const optionsResponsable = [
    { valeur: '', libelle: 'Personne pour l\'instant (tâche libre)' },
    ...personnes.map((personne) => ({ valeur: personne.id, libelle: `${personne.prenom} ${personne.nom}` })),
  ]

  return (
    <form onSubmit={envoyer} noValidate className="apparaitre space-y-4 rounded-3xl border-2 border-orange/40 bg-creme p-5">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-orange-fonce">{tache ? 'Modifier la tâche' : 'Nouvelle tâche'}</p>

      <Champ label="Titre" name="titre" placeholder="Acheter les boissons" autoFocus
        value={champs.titre} onChange={(e) => changer('titre', e.target.value)} erreur={erreurs.titre} />

      <div>
        <label htmlFor="description-tache" className="mb-1.5 block text-sm font-medium">Détails (facultatif)</label>
        <textarea id="description-tache" rows={2} placeholder="Ce qu'il faut savoir pour la faire…"
          value={champs.description} onChange={(e) => changer('description', e.target.value)}
          className="w-full rounded-xl border-2 border-encre/10 bg-creme px-4 py-3 outline-none transition-colors hover:border-encre/25 focus:border-orange" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <ChoixDateHeure label="À faire avant le (facultatif)" name="echeance" valeur={champs.echeance}
            heureParDefaut="18:00" onChange={(valeur) => changer('echeance', valeur)} erreur={erreurs.echeance} />
          {champs.echeance && (
            <button type="button" onClick={() => changer('echeance', '')} className="mt-1 cursor-pointer text-sm text-encre/60 underline hover:text-encre">
              Pas d'échéance
            </button>
          )}
        </div>
        <ListeDeroulante label="Priorité" afficherLabel valeur={champs.priorite} options={enOptions(priorites)}
          onChange={(valeur) => changer('priorite', valeur)} />
      </div>

      <div>
        <ListeDeroulante label="Qui s'en occupe ?" afficherLabel valeur={champs.responsable_id} options={optionsResponsable}
          onChange={(valeur) => changer('responsable_id', valeur)} />
        {erreurs.responsable_id && <p className="mt-1.5 text-sm text-grenade">{erreurs.responsable_id}</p>}
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Bouton type="button" variante="secondaire" pleineLargeur={false} onClick={onAnnuler}>Annuler</Bouton>
        <Bouton pleineLargeur={false} enCours={enCours}>{tache ? 'Enregistrer' : 'Ajouter la tâche'}</Bouton>
      </div>
    </form>
  )
}

export default FormulaireTache
