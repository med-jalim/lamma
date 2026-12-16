import { useEffect, useRef, useState } from 'react'
import { FileUp, Send, UserPlus, X } from 'lucide-react'
import api from '../../api/client'
import { erreursDesChamps, messageGeneral } from '../../api/erreurs'
import Bouton from '../Bouton'
import Alerte from '../Alerte'
import FenetreConfirmation from '../FenetreConfirmation'
import { extraireEmails, reponses } from '../../utils/invitations'
import { pluriel } from '../../utils/pluriel'

/*
  Les invités d'un événement, côté organisateur :
  - INV-08 : les compteurs (vient, peut-être, ne vient pas, sans réponse, liste d'attente)
  - INV-01 : inviter plusieurs adresses (saisie ou fichier CSV)
  - la liste des invités, avec leur réponse
  peutInviter : faux tant que l'événement n'est pas publié
*/
function Invites({ evenementId, peutInviter, onChangement }) {
  const [donnees, setDonnees] = useState(null) // { invitations, compteurs, places_occupees }
  const [texte, setTexte] = useState('')       // les adresses tapées ou importées
  const [erreur, setErreur] = useState('')
  const [message, setMessage] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [aRetirer, setARetirer] = useState(null) // l'invité dont on demande confirmation
  const [retraitEnCours, setRetraitEnCours] = useState(false)
  // Formulaire d'invitation ouvert ? null = pas encore choisi : ouvert seulement s'il n'y a encore personne
  const [formulaireOuvert, setFormulaireOuvert] = useState(null)
  const fichier = useRef(null)

  useEffect(() => {
    api.get(`/evenements/${evenementId}/invitations`).then((reponse) => setDonnees(reponse.data))
  }, [evenementId])

  // Les nouvelles données renvoyées par l'API remplacent les anciennes ;
  // la page parente met à jour le nombre de places
  function mettreAJour(nouvelles) {
    setDonnees(nouvelles)
    onChangement(nouvelles.places_occupees)
  }

  const emails = extraireEmails(texte)

  // INV-01 : un fichier CSV est lu dans le navigateur, puis ses adresses sont ajoutées au champ
  async function importer(evenement) {
    const contenu = await evenement.target.files[0]?.text()
    if (contenu) {
      const trouvees = extraireEmails(contenu)
      setTexte((avant) => [avant.trim(), ...trouvees].filter(Boolean).join('\n'))
      setMessage(`${pluriel(trouvees.length, 'adresse trouvée', 'adresses trouvées')} dans le fichier.`)
    }
    evenement.target.value = '' // pour pouvoir réimporter le même fichier
  }

  async function envoyer(evenement) {
    evenement.preventDefault()
    setErreur('')
    setMessage('')
    if (emails.length === 0) {
      setErreur('Écrivez au moins une adresse e-mail valide.')
      return
    }
    setEnCours(true)
    try {
      const reponse = await api.post(`/evenements/${evenementId}/invitations`, { emails })
      mettreAJour(reponse.data)
      setMessage(reponse.data.message)
      setTexte('')
    } catch (e) {
      setErreur(Object.values(erreursDesChamps(e))[0] ?? messageGeneral(e))
    } finally {
      setEnCours(false)
    }
  }

  // Appelée par la fenêtre de confirmation, une fois que l'organisateur a confirmé
  async function retirer() {
    setRetraitEnCours(true)
    try {
      const reponse = await api.delete(`/evenements/${evenementId}/invitations/${aRetirer.id}`)
      mettreAJour(reponse.data)
      setMessage(`${aRetirer.email} ne fait plus partie des invités.`)
    } finally {
      setRetraitEnCours(false)
      setARetirer(null)
    }
  }

  if (!donnees) {
    return <p className="mt-8 text-encre/60">Chargement des invités…</p>
  }
  const afficherFormulaire = formulaireOuvert ?? donnees.invitations.length === 0

  return (
    <section className="mt-8" aria-labelledby="titre-invites">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="titre-invites" className="font-titre text-3xl">Invités</h2>
        {/* Quand des proches sont déjà invités, le formulaire reste plié derrière ce bouton */}
        {peutInviter && !afficherFormulaire && (
          <Bouton type="button" pleineLargeur={false} onClick={() => setFormulaireOuvert(true)}>
            <UserPlus size={18} /> Inviter des proches
          </Bouton>
        )}
      </div>

      {/* INV-08 : un compteur par réponse */}
      <dl className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
        {Object.entries(reponses).map(([cle, { libelle }]) => (
          <div key={cle} className="rounded-2xl bg-creme px-3 py-3 sm:px-4">
            <dt className="text-xs text-encre/60">{libelle}</dt>
            <dd className="font-titre text-3xl tabular-nums">{donnees.compteurs[cle]}</dd>
          </div>
        ))}
      </dl>

      {/* INV-01 : inviter */}
      {peutInviter && afficherFormulaire && (
        <form onSubmit={envoyer} noValidate className="mt-6 rounded-3xl bg-creme p-6">
          <label htmlFor="emails-invites" className="block text-sm font-medium">Adresses e-mail à inviter</label>
          <textarea
            id="emails-invites"
            rows={3}
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            placeholder={'sara@exemple.ma\nomar@exemple.ma'}
            aria-invalid={erreur ? 'true' : 'false'}
            aria-describedby="emails-invites-aide"
            className={`mt-1.5 w-full rounded-xl border-2 bg-white/60 px-4 py-3 outline-none transition-colors placeholder:text-encre/35 focus:border-orange
              ${erreur ? 'border-grenade' : 'border-encre/10 hover:border-encre/25'}`}
          />
          <p id="emails-invites-aide" className="mt-1.5 text-sm text-encre/60">
            Une par ligne, ou séparées par des virgules.
            {emails.length > 0 && <strong className="text-encre"> {pluriel(emails.length, 'adresse prête', 'adresses prêtes')}.</strong>}
          </p>
          {erreur && <p className="apparaitre mt-1.5 text-sm text-grenade">{erreur}</p>}
          {message && <div className="mt-3"><Alerte type="succes">{message}</Alerte></div>}

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Bouton enCours={enCours} pleineLargeur={false}><Send size={18} /> Envoyer les invitations</Bouton>
            <Bouton type="button" variante="secondaire" pleineLargeur={false} onClick={() => fichier.current.click()}>
              <FileUp size={18} /> Importer un fichier CSV
            </Bouton>
            <input ref={fichier} type="file" accept=".csv,.txt,text/csv" onChange={importer} className="hidden" />
            {donnees.invitations.length > 0 && (
              <button type="button" onClick={() => setFormulaireOuvert(false)} className="cursor-pointer px-3 py-3 text-sm text-encre/60 underline hover:text-encre sm:ml-auto">
                Fermer
              </button>
            )}
          </div>
        </form>
      )}
      {!peutInviter && (
        <p className="mt-6 rounded-3xl bg-creme p-6 text-encre/70">Publiez l'événement pour envoyer les invitations.</p>
      )}
      {/* Le message de succès reste visible même quand le formulaire est fermé */}
      {message && !afficherFormulaire && <div className="mt-4"><Alerte type="succes">{message}</Alerte></div>}

      {/* La liste des invités */}
      {donnees.invitations.length > 0 && (
        <ul className="mt-6 divide-y divide-encre/10 rounded-3xl bg-creme px-6">
          {donnees.invitations.map((invitation) => (
            <li key={invitation.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate">{invitation.nom ?? invitation.email}</span>
                {(invitation.nb_accompagnants > 0 || invitation.regime) && (
                  <span className="block text-sm text-encre/60">
                    {invitation.nb_accompagnants > 0 && `+ ${pluriel(invitation.nb_accompagnants, 'accompagnant', 'accompagnants')}`}
                    {invitation.nb_accompagnants > 0 && invitation.regime && ' · '}
                    {invitation.regime}
                  </span>
                )}
              </span>
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${reponses[invitation.statut].couleur}`}>
                {reponses[invitation.statut].libelle}
              </span>
              <button onClick={() => setARetirer(invitation)} aria-label={`Retirer ${invitation.email}`}
                className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-encre/50 hover:bg-grenade/10 hover:text-grenade">
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <FenetreConfirmation
        ouverte={aRetirer !== null}
        titre="Retirer cet invité ?"
        texte={aRetirer && `${aRetirer.email} ne pourra plus répondre. S'il venait, sa place revient à la liste d'attente.`}
        libelle="Retirer"
        enCours={retraitEnCours}
        onConfirmer={retirer}
        onAnnuler={() => setARetirer(null)}
      />
    </section>
  )
}

export default Invites
