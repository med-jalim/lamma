import { useEffect, useRef, useState } from 'react'
import { BellRing, FileUp, Mail, Send, UserPlus, Users, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import { erreursDesChamps, messageGeneral } from '../../api/erreurs'
import Bouton from '../Bouton'
import Alerte from '../Alerte'
import FenetreConfirmation from '../FenetreConfirmation'
import Fenetre from '../Fenetre'
import ChampEmails from './ChampEmails'
import ImageGroupe from '../groupe/ImageGroupe'
import { SqueletteInvites } from '../Squelettes'
import { extraireEmails, reponses } from '../../utils/invitations'
import { pluriel } from '../../utils/pluriel'

/*
  Les invités d'un événement, côté organisateur :
  - INV-08 : les compteurs (vient, peut-être, ne vient pas, sans réponse, liste d'attente)
  - INV-01 : inviter plusieurs adresses (saisie ou fichier CSV)
  - GRP-03 : ou inviter tout un groupe de proches en une action
  - la liste des invités, avec leur réponse
  groupe : le groupe à qui l'événement est réservé (EVT-02), ou null
  peutInviter : faux tant que l'événement n'est pas publié
  ouvrirFenetre : vrai si on arrive par le bouton « Inviter » de l'aperçu
*/
function Invites({ evenementId, groupe, peutInviter, ouvrirFenetre, onChangement }) {
  const [donnees, setDonnees] = useState(null) // { invitations, compteurs, places_occupees }
  const [emails, setEmails] = useState([])     // les adresses prêtes à inviter
  const [saisie, setSaisie] = useState('')     // l'adresse en cours de frappe
  const [erreur, setErreur] = useState('')
  const [message, setMessage] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [aRetirer, setARetirer] = useState(null) // l'invité dont on demande confirmation
  const [retraitEnCours, setRetraitEnCours] = useState(false)
  const [fenetreOuverte, setFenetreOuverte] = useState(ouvrirFenetre) // la fenêtre « Inviter des proches »
  const [relanceEnCours, setRelanceEnCours] = useState(null) // l'id de l'invité qu'on relance
  const fichier = useRef(null)
  const [mode, setMode] = useState('emails') // dans la fenêtre : 'emails' ou 'groupe'
  const [groupes, setGroupes] = useState(null) // mes groupes, chargés la première fois qu'on choisit « Un groupe »
  const [groupeChoisi, setGroupeChoisi] = useState(null)

  useEffect(() => {
    api.get(`/evenements/${evenementId}/invitations`).then((reponse) => setDonnees(reponse.data))
  }, [evenementId])

  // Les nouvelles données renvoyées par l'API remplacent les anciennes ;
  // la page parente met à jour le nombre de places
  function mettreAJour(nouvelles) {
    setDonnees(nouvelles)
    onChangement(nouvelles.places_occupees)
  }

  // Une adresse tapée mais pas encore validée avec Entrée compte aussi
  const dejaInvites = donnees?.invitations.map((invitation) => invitation.email) ?? []
  const aInviter = [...new Set([...emails, ...extraireEmails(saisie)])].filter((email) => !dejaInvites.includes(email))

  // INV-01 : un fichier CSV est lu dans le navigateur, puis ses adresses sont ajoutées au champ
  async function importer(evenement) {
    const champ = evenement.target
    const contenu = await champ.files[0]?.text()
    if (contenu) {
      const trouvees = extraireEmails(contenu).filter((email) => !dejaInvites.includes(email))
      setEmails((avant) => [...new Set([...avant, ...trouvees])])
      setErreur(trouvees.length === 0 ? 'Aucune nouvelle adresse dans ce fichier.' : '')
    }
    champ.value = '' // pour pouvoir réimporter le même fichier
  }

  async function envoyer(evenement) {
    evenement.preventDefault()
    setErreur('')
    setMessage('')
    if (aInviter.length === 0) {
      setErreur('Ajoutez au moins une nouvelle adresse e-mail.')
      return
    }
    setEnCours(true)
    try {
      const reponse = await api.post(`/evenements/${evenementId}/invitations`, { emails: aInviter })
      mettreAJour(reponse.data)
      setMessage(reponse.data.message) // affiché sur la page, une fois la fenêtre fermée
      setEmails([])
      setSaisie('')
      setFenetreOuverte(false)
    } catch (e) {
      setErreur(Object.values(erreursDesChamps(e))[0] ?? messageGeneral(e))
    } finally {
      setEnCours(false)
    }
  }

  function fermerFenetre() {
    setFenetreOuverte(false)
    setErreur('')
  }

  // GRP-03 : la liste de mes groupes n'est demandée qu'une fois, quand on en a besoin
  function choisirMode(nouveau) {
    setMode(nouveau)
    setErreur('')
    if (nouveau === 'groupe' && groupes === null) {
      api.get('/groupes').then((reponse) => setGroupes(reponse.data))
    }
  }

  // GRP-03 : tous les membres du groupe reçoivent leur invitation
  async function inviterGroupe() {
    setErreur('')
    setEnCours(true)
    try {
      const reponse = await api.post(`/evenements/${evenementId}/invitations/groupe`, { groupe_id: groupeChoisi.id })
      mettreAJour(reponse.data)
      setMessage(reponse.data.message)
      setGroupeChoisi(null)
      setFenetreOuverte(false)
    } catch (e) {
      setErreur(messageGeneral(e))
    } finally {
      setEnCours(false)
    }
  }

  // INV-06 : renvoyer un e-mail à quelqu'un qui n'a pas répondu
  async function relancer(invitation) {
    setRelanceEnCours(invitation.id)
    setErreur('')
    setMessage('')
    try {
      const reponse = await api.post(`/evenements/${evenementId}/invitations/${invitation.id}/relancer`)
      mettreAJour(reponse.data)
      setMessage(reponse.data.message)
    } catch (e) {
      setErreur(messageGeneral(e))
    } finally {
      setRelanceEnCours(null)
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
    return <SqueletteInvites />
  }

  return (
    <section aria-labelledby="titre-invites">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="titre-invites" className="font-titre text-3xl">Invités</h2>
        {/* Le formulaire d'invitation s'ouvre dans une fenêtre, au milieu de l'écran */}
        {peutInviter && (
          <Bouton type="button" pleineLargeur={false} onClick={() => { setErreur(''); setMessage(''); setFenetreOuverte(true) }}>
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

      {!peutInviter && (
        <p className="mt-6 rounded-3xl bg-creme p-6 text-encre/70">Publiez l'événement pour envoyer les invitations.</p>
      )}
      {message && <div className="mt-4"><Alerte type="succes">{message}</Alerte></div>}
      {erreur && !fenetreOuverte && <div className="mt-4"><Alerte type="erreur">{erreur}</Alerte></div>}

      {/* Personne n'est encore invité : une seule action proposée */}
      {peutInviter && donnees.invitations.length === 0 && (
        <div className="mt-6 flex flex-col items-center rounded-3xl border-2 border-dashed border-encre/15 px-6 py-10 text-center">
          <p className="font-titre text-2xl">{groupe ? 'Pas encore de réponse' : 'Personne n\'est encore invité'}</p>
          <p className="mt-1 text-pretty text-encre/60">
            {groupe
              ? `Les membres de « ${groupe.nom} » voient l'événement et répondent eux-mêmes. Vous pouvez aussi inviter d'autres proches.`
              : 'Ajoutez les adresses e-mail de vos proches : chacun reçoit son lien pour répondre.'}
          </p>
          <div className="mt-5">
            <Bouton type="button" pleineLargeur={false} onClick={() => setFenetreOuverte(true)}><UserPlus size={18} /> Inviter des proches</Bouton>
          </div>
        </div>
      )}

      {/* INV-01 : la fenêtre pour inviter (adresses tapées ou fichier CSV) */}
      <Fenetre ouverte={fenetreOuverte} titre="Inviter des proches" onFermer={fermerFenetre}>
        {/* Deux façons d'inviter : des adresses, ou un groupe entier */}
        <div className="mb-5 flex rounded-xl bg-encre/5 p-1" role="group" aria-label="Façon d'inviter">
          {[{ valeur: 'emails', libelle: 'Des adresses', Icone: Mail }, { valeur: 'groupe', libelle: 'Un groupe', Icone: Users }].map(({ valeur, libelle, Icone }) => (
            <button key={valeur} type="button" onClick={() => choisirMode(valeur)} aria-pressed={mode === valeur}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors
                ${mode === valeur ? 'bg-creme text-encre shadow-sm' : 'text-encre/60 hover:text-encre'}`}>
              <Icone size={16} /> {libelle}
            </button>
          ))}
        </div>

        {mode === 'groupe' && (
          <div>
            {groupes === null && (
              <div role="status" className="space-y-2">
                <span className="sr-only">Chargement des groupes…</span>
                {[1, 2].map((n) => <span key={n} aria-hidden="true" className="block h-16 rounded-2xl bg-encre/10 motion-safe:animate-pulse" />)}
              </div>
            )}
            {groupes && groupes.length === 0 && (
              <div className="rounded-2xl border-2 border-dashed border-encre/15 p-6 text-center">
                <p className="font-medium">Vous n'avez pas encore de groupe</p>
                <p className="mt-1 text-sm text-encre/60">Un groupe, c'est « La famille » ou « Les amis » : on les invite en un clic.</p>
                <Link to="/groupes" className="mt-3 inline-block text-sm font-medium text-menthe hover:underline">Créer un groupe</Link>
              </div>
            )}
            {groupes && groupes.length > 0 && (
              <div className="max-h-72 space-y-2 overflow-y-auto" role="radiogroup" aria-label="Groupe à inviter">
                {groupes.map((groupe) => (
                  <button key={groupe.id} type="button" role="radio" aria-checked={groupeChoisi?.id === groupe.id} onClick={() => setGroupeChoisi(groupe)}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 text-left transition-colors
                      ${groupeChoisi?.id === groupe.id ? 'border-orange bg-orange/5' : 'border-encre/10 hover:border-encre/25'}`}>
                    <ImageGroupe groupe={groupe} taille="size-11" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{groupe.nom}</span>
                      <span className="block text-sm text-encre/60">{pluriel(groupe.nb_membres, 'membre', 'membres')}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
            {erreur && <p className="apparaitre mt-3 text-sm text-grenade">{erreur}</p>}
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              <Bouton type="button" variante="secondaire" onClick={fermerFenetre}>Annuler</Bouton>
              <Bouton type="button" enCours={enCours} disabled={!groupeChoisi} onClick={inviterGroupe}>
                <Send size={18} /> {groupeChoisi ? 'Inviter le groupe' : 'Choisissez un groupe'}
              </Bouton>
            </div>
          </div>
        )}

        <form onSubmit={envoyer} noValidate className={mode === 'emails' ? '' : 'hidden'}>
          <ChampEmails emails={emails} onChange={(liste) => { setEmails(liste); setErreur('') }}
            saisie={saisie} onSaisie={setSaisie} dejaInvites={dejaInvites} erreur={erreur} />

          <button type="button" onClick={() => fichier.current.click()}
            className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-menthe hover:underline">
            <FileUp size={16} /> Importer un fichier CSV
          </button>
          <input ref={fichier} type="file" accept=".csv,.txt,text/csv" onChange={importer} className="hidden" />

          <p className="mt-4 rounded-xl bg-menthe-pale p-3 text-sm text-encre/80">
            Chacun reçoit un e-mail et répond en un clic, sans créer de compte.
          </p>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Bouton type="button" variante="secondaire" onClick={fermerFenetre}>Annuler</Bouton>
            <Bouton enCours={enCours}>
              <Send size={18} /> {aInviter.length > 0 ? `Envoyer ${pluriel(aInviter.length, 'invitation', 'invitations')}` : 'Envoyer'}
            </Bouton>
          </div>
        </form>
      </Fenetre>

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
              {/* Sans réponse : un rappel en un toucher (le serveur limite à un e-mail par heure). Sur téléphone, le bouton passe sous le nom */}
              {peutInviter && invitation.peut_etre_relancee && (
                <button type="button" onClick={() => relancer(invitation)} disabled={relanceEnCours !== null} aria-label={`Relancer ${invitation.email}`}
                  className="order-last -ml-2.5 flex h-10 w-full cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-menthe hover:bg-menthe/10 disabled:opacity-50 sm:order-none sm:ml-0 sm:w-auto">
                  <BellRing size={16} aria-hidden="true" /> Relancer
                </button>
              )}
              <button type="button" onClick={() => setARetirer(invitation)} aria-label={`Retirer ${invitation.email}`}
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
