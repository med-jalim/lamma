import { useRef, useState } from 'react'
import { Check, Paperclip, X } from 'lucide-react'
import { erreursDesChamps } from '../../api/erreurs'
import Champ from '../Champ'
import Bouton from '../Bouton'
import ChoixDateHeure from '../ChoixDateHeure'
import ListeDeroulante from '../ListeDeroulante'
import Avatar from '../Avatar'
import { argent, aujourdhui, lireMontant } from '../../utils/argent'

/*
  BUD-02 : le formulaire d'une dépense (dans une Fenetre).
  - depense : la dépense à modifier, ou null pour une nouvelle
  - budget  : les données de l'onglet (catégories, participants, moi, est_organisateur, devise)
  - onEnregistrer(formData) : envoie au serveur ; en cas d'erreur 422, les messages s'affichent sous les champs
  On envoie un FormData (et pas du JSON) parce que le formulaire peut contenir le ticket (un fichier).
*/
function FormulaireDepense({ depense, budget, onEnregistrer, onAnnuler }) {
  const tousLesParticipants = budget.participants.map((personne) => personne.id)

  const [champs, setChamps] = useState({
    libelle: depense?.libelle ?? '',
    montant: depense ? String(depense.montant).replace('.', ',') : '',
    categorie_depense_id: depense?.categorie.id ?? budget.categories[0].id,
    date_depense: depense?.date_depense ?? aujourdhui(),
    payeur_id: depense?.payeur_id ?? budget.moi,
    concernes: depense?.concernes ?? tousLesParticipants, // par défaut : tout le monde partage
  })
  const [ticket, setTicket] = useState(null)            // le nouveau fichier choisi
  const [retirerTicket, setRetirerTicket] = useState(false)
  const [erreurs, setErreurs] = useState({})
  const [enCours, setEnCours] = useState(false)
  const choixFichier = useRef(null)

  function changer(nom, valeur) {
    setChamps((avant) => ({ ...avant, [nom]: valeur }))
  }

  // Ajoute ou enlève une personne de la liste des personnes concernées
  function basculer(id) {
    const concernes = champs.concernes.includes(id)
      ? champs.concernes.filter((autre) => autre !== id)
      : [...champs.concernes, id]
    changer('concernes', concernes)
  }

  async function envoyer(evenement) {
    evenement.preventDefault()

    // Les vérifications simples se font tout de suite, sans attendre le serveur
    const nouvellesErreurs = {}
    if (champs.libelle.trim() === '') {
      nouvellesErreurs.libelle = 'Dites ce qui a été acheté.'
    }
    if (!(lireMontant(champs.montant) > 0)) {
      nouvellesErreurs.montant = 'Indiquez un montant, par exemple 150 ou 49,90.'
    }
    if (champs.concernes.length === 0) {
      nouvellesErreurs.concernes = 'Choisissez au moins une personne.'
    }
    setErreurs(nouvellesErreurs)
    if (Object.keys(nouvellesErreurs).length > 0) {
      return
    }

    const donnees = new FormData()
    donnees.append('libelle', champs.libelle)
    donnees.append('montant', champs.montant)
    donnees.append('categorie_depense_id', champs.categorie_depense_id)
    donnees.append('date_depense', champs.date_depense)
    donnees.append('payeur_id', champs.payeur_id)
    champs.concernes.forEach((id) => donnees.append('concernes[]', id))
    if (ticket) {
      donnees.append('justificatif', ticket)
    }
    if (retirerTicket) {
      donnees.append('retirer_justificatif', '1')
    }

    setEnCours(true)
    try {
      await onEnregistrer(donnees)
    } catch (erreur) {
      setErreurs(erreursDesChamps(erreur))
      setEnCours(false)
    }
  }

  // La part de chacun, affichée en direct sous la liste des personnes
  const montant = lireMontant(champs.montant)
  const part = montant > 0 && champs.concernes.length > 0 ? montant / champs.concernes.length : null

  const optionsCategories = budget.categories.map((categorie) => ({ valeur: categorie.id, libelle: categorie.libelle }))
  const optionsPayeur = budget.participants.map((personne) => ({ valeur: personne.id, libelle: `${personne.prenom} ${personne.nom}` }))
  const ticketActuel = depense?.justificatif && !retirerTicket && !ticket

  return (
    <form onSubmit={envoyer} noValidate className="space-y-4">
      <Champ label="Qu'est-ce qui a été acheté ?" name="libelle" value={champs.libelle} maxLength={120}
        placeholder="Ex. : courses au marché" onChange={(e) => changer('libelle', e.target.value)} erreur={erreurs.libelle} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Champ label={`Montant (${budget.devise})`} name="montant" inputMode="decimal" value={champs.montant}
          placeholder="0" className="tabular-nums" onChange={(e) => changer('montant', e.target.value)} erreur={erreurs.montant} />
        <ChoixDateHeure label="Date de l'achat" name="date_depense" sansHeure aDroite
          valeur={champs.date_depense} onChange={(valeur) => changer('date_depense', valeur || aujourdhui())} erreur={erreurs.date_depense} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ListeDeroulante label="Catégorie" afficherLabel valeur={champs.categorie_depense_id} options={optionsCategories}
          onChange={(valeur) => changer('categorie_depense_id', valeur)} />
        {/* Un organisateur peut saisir l'achat de quelqu'un d'autre ; un invité saisit ses propres achats */}
        {budget.est_organisateur ? (
          <ListeDeroulante label="Payé par" afficherLabel valeur={champs.payeur_id} options={optionsPayeur}
            onChange={(valeur) => changer('payeur_id', valeur)} />
        ) : (
          <div>
            <p className="mb-1.5 text-sm font-medium">Payé par</p>
            <p className="flex h-12 items-center rounded-xl bg-encre/5 px-4 text-encre/70">Vous</p>
          </div>
        )}
      </div>
      {erreurs.payeur_id && <p className="apparaitre text-sm text-grenade">{erreurs.payeur_id}</p>}

      {/* Les personnes qui partagent la dépense (PARTAGER) */}
      {/* La légende doit être le premier enfant du fieldset : elle est lue par les lecteurs d'écran,
          le texte visible juste en dessous est le même (caché aux lecteurs pour ne pas le lire deux fois) */}
      <fieldset>
        <legend className="sr-only">Partagé entre</legend>
        <div className="mb-2 flex items-center justify-between gap-3">
          <p aria-hidden="true" className="text-sm font-medium">Partagé entre</p>
          <button type="button" className="cursor-pointer text-sm font-medium text-menthe hover:underline"
            onClick={() => changer('concernes', champs.concernes.length === tousLesParticipants.length ? [] : tousLesParticipants)}>
            {champs.concernes.length === tousLesParticipants.length ? 'Tout décocher' : 'Tout le monde'}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {budget.participants.map((personne) => {
            const choisie = champs.concernes.includes(personne.id)
            return (
              <button key={personne.id} type="button" aria-pressed={choisie} onClick={() => basculer(personne.id)}
                className={`flex h-11 cursor-pointer items-center gap-2 rounded-full border-2 pl-1 pr-4 text-sm transition-colors
                  ${choisie ? 'border-menthe bg-menthe-pale' : 'border-encre/10 bg-creme text-encre/60 hover:border-encre/25'}`}>
                <Avatar utilisateur={personne} taille="size-8" />
                {personne.id === budget.moi ? 'Moi' : personne.prenom}
                {choisie && <Check size={16} className="text-menthe" aria-hidden="true" />}
              </button>
            )
          })}
        </div>
        {erreurs.concernes
          ? <p className="apparaitre mt-1.5 text-sm text-grenade">{erreurs.concernes}</p>
          : part !== null && <p className="mt-2 text-sm text-encre/60 tabular-nums">Soit {argent(part, budget.devise)} par personne.</p>}
      </fieldset>

      {/* Le ticket (justificatif) : une photo ou un PDF, envoyé dans Cloudflare R2 */}
      <div>
        <p className="mb-1.5 text-sm font-medium">Ticket <span className="font-normal text-encre/50">(facultatif)</span></p>
        <input ref={choixFichier} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only"
          id="justificatif" onChange={(e) => { setTicket(e.target.files[0] ?? null); setRetirerTicket(false) }} />
        {ticket || ticketActuel ? (
          <div className="flex h-12 items-center gap-3 rounded-xl bg-menthe-pale px-4">
            <Paperclip size={16} className="shrink-0 text-menthe" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-sm">{ticket ? ticket.name : 'Ticket enregistré'}</span>
            <button type="button" aria-label="Retirer le ticket" className="grid size-8 cursor-pointer place-items-center rounded-lg hover:bg-encre/5"
              onClick={() => { setTicket(null); setRetirerTicket(Boolean(depense?.justificatif)); choixFichier.current.value = '' }}>
              <X size={16} />
            </button>
          </div>
        ) : (
          <label htmlFor="justificatif"
            className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-encre/15 text-sm text-encre/70 hover:border-encre/30">
            <Paperclip size={16} aria-hidden="true" /> Joindre une photo ou un PDF (5 Mo au plus)
          </label>
        )}
        {erreurs.justificatif && <p className="apparaitre mt-1.5 text-sm text-grenade">{erreurs.justificatif}</p>}
      </div>

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Bouton type="button" variante="secondaire" pleineLargeur={false} onClick={onAnnuler}>Annuler</Bouton>
        <Bouton enCours={enCours} pleineLargeur={false}>{depense ? 'Enregistrer' : 'Ajouter la dépense'}</Bouton>
      </div>
    </form>
  )
}

export default FormulaireDepense
