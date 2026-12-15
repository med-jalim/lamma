import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Copy, ExternalLink, MapPin, Pencil, Send, Trash2, Users } from 'lucide-react'
import api from '../api/client'
import { erreursDesChamps, messageGeneral } from '../api/erreurs'
import MiseEnPageApp from '../components/MiseEnPageApp'
import IconeCategorie from '../components/IconeCategorie'
import BadgeStatut from '../components/BadgeStatut'
import Bouton from '../components/Bouton'
import Alerte from '../components/Alerte'
import Champ from '../components/Champ'
import CoOrganisateurs from '../components/CoOrganisateurs'
import Invites from '../components/evenement/Invites'
import Taches from '../components/evenement/Taches'
import FenetreConfirmation from '../components/FenetreConfirmation'
import { reponses } from '../utils/invitations'
import { dateLongue } from '../utils/dates'

// Page de détail d'un événement, avec les actions de l'organisateur (EVT-03 à EVT-07)
function EvenementDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [evenement, setEvenement] = useState(null)
  const [message, setMessage] = useState(null)        // { type, texte } affiché en haut
  const [enCours, setEnCours] = useState('')          // nom de l'action en cours d'envoi
  const [annulation, setAnnulation] = useState(false) // formulaire d'annulation ouvert ?
  const [motif, setMotif] = useState('')
  const [erreurMotif, setErreurMotif] = useState('')
  const [suppression, setSuppression] = useState(false) // fenêtre « Supprimer ce brouillon ? » ouverte ?

  useEffect(() => {
    api.get(`/evenements/${id}`)
      .then((reponse) => setEvenement(reponse.data.data))
      .catch(() => navigate('/evenements')) // pas le droit (403) ou introuvable (404)
  }, [id, navigate])

  // Publier (O4) : le serveur refuse avec un message si des informations manquent
  async function publier() {
    setEnCours('publier')
    setMessage(null)
    try {
      const reponse = await api.post(`/evenements/${id}/publier`)
      setEvenement({ ...evenement, ...reponse.data.data })
      setMessage({ type: 'succes', texte: 'Événement publié ! Invitez vos proches juste en dessous.' })
    } catch (erreur) {
      setMessage({ type: 'erreur', texte: messageGeneral(erreur) })
    } finally {
      setEnCours('')
    }
  }

  // Annuler (O7) avec un motif obligatoire
  async function annuler(e) {
    e.preventDefault()
    setEnCours('annuler')
    setErreurMotif('')
    try {
      const reponse = await api.post(`/evenements/${id}/annuler`, { motif })
      setEvenement({ ...evenement, ...reponse.data.data })
      setAnnulation(false)
    } catch (erreur) {
      setErreurMotif(erreursDesChamps(erreur).motif ?? messageGeneral(erreur))
    } finally {
      setEnCours('')
    }
  }

  // Supprimer un brouillon (EVT-06), appelée par la fenêtre de confirmation
  async function supprimer() {
    setEnCours('supprimer')
    try {
      await api.delete(`/evenements/${id}`)
      navigate('/evenements')
    } catch (erreur) {
      setMessage({ type: 'erreur', texte: messageGeneral(erreur) })
      setSuppression(false)
    } finally {
      setEnCours('')
    }
  }

  // Copier le lien public (EVT-08) dans le presse-papiers
  async function copierLien() {
    await navigator.clipboard.writeText(`${window.location.origin}/e/${evenement.jeton_public}`)
    setMessage({ type: 'succes', texte: 'Lien copié. Collez-le dans WhatsApp ou par e-mail.' })
  }

  if (!evenement) {
    return <MiseEnPageApp><p className="text-encre/60">Chargement…</p></MiseEnPageApp>
  }
  const estOrganisateur = evenement.role !== 'invite'
  const statut = evenement.statut

  return (
    <MiseEnPageApp>
      <Link to="/evenements" className="inline-flex items-center gap-2 text-sm font-medium text-menthe hover:underline">
        <ArrowLeft size={16} /> Mes événements
      </Link>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_22rem]">
        {/* Colonne principale : les informations (min-w-0 : les colonnes de tâches défilent sans élargir la page) */}
        <div className="min-w-0">
          {message && <Alerte type={message.type}>{message.texte}</Alerte>}
          {statut === 'annule' && <Alerte type="erreur">Événement annulé : {evenement.motif_annulation}</Alerte>}

          <div className="flex flex-wrap items-center gap-3">
            <p className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-menthe">
              <IconeCategorie nom={evenement.categorie.icone} taille={14} /> {evenement.categorie.libelle}
            </p>
            <BadgeStatut statut={statut} />
          </div>
          <h1 className="mt-3 font-titre text-5xl leading-tight sm:text-6xl">{evenement.titre}</h1>

          <div className="mt-6 space-y-3 text-lg">
            <p className="flex items-start gap-3"><CalendarDays className="mt-1 shrink-0 text-orange" /> {dateLongue(evenement.date_debut)}</p>
            <p className="flex items-start gap-3">
              <MapPin className="mt-1 shrink-0 text-orange" />
              <span>
                {evenement.lieu_nom ?? 'Lieu à définir'}
                {evenement.lieu_adresse && <span className="block text-base text-encre/60">{evenement.lieu_adresse}</span>}
                {evenement.lien_carte && (
                  <a href={evenement.lien_carte} target="_blank" rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-base font-medium text-menthe hover:underline">
                    Voir sur la carte <ExternalLink size={14} />
                  </a>
                )}
              </span>
            </p>
            <p className="flex items-start gap-3">
              <Users className="mt-1 shrink-0 text-orange" />
              {evenement.places_occupees} place(s) confirmée(s){evenement.capacite ? ` sur ${evenement.capacite}` : ''}
              {evenement.max_accompagnants > 0 && ` · jusqu'à ${evenement.max_accompagnants} accompagnant(s) par invité`}
            </p>
          </div>

          {evenement.description && (
            <p className="mt-8 whitespace-pre-line rounded-3xl bg-creme p-6 leading-relaxed">{evenement.description}</p>
          )}

          {/* Organisateurs : les invités (module INV) */}
          {estOrganisateur && (
            <Invites evenementId={id} peutInviter={['publie', 'en_cours'].includes(statut)}
              onChangement={(places) => setEvenement((avant) => ({ ...avant, places_occupees: places }))} />
          )}

          {/* Invité connecté : sa réponse, et le lien pour la changer */}
          {evenement.mon_invitation && (
            <div className="mt-8 flex flex-wrap items-center gap-4 rounded-3xl bg-creme p-6">
              <p className="flex-1">
                Votre réponse :{' '}
                <span className={`rounded-full px-3 py-1 text-sm font-medium ${reponses[evenement.mon_invitation.statut].couleur}`}>
                  {reponses[evenement.mon_invitation.statut].libelle}
                </span>
              </p>
              <Link to={`/invitation/${evenement.mon_invitation.jeton}`}
                className="flex h-12 items-center rounded-xl bg-encre px-5 font-medium text-creme hover:bg-encre/90">
                {evenement.mon_invitation.statut === 'sans_reponse' ? 'Répondre' : 'Changer ma réponse'}
              </Link>
            </div>
          )}

          {/* Tâches (module TAC) : pour les organisateurs et les invités */}
          <Taches evenementId={id} categorieId={evenement.categorie.id}
            peutPrendre={estOrganisateur || Boolean(evenement.mon_invitation)}
            modifiable={['brouillon', 'publie', 'en_cours'].includes(statut)} />
        </div>

        {/* Colonne de droite : actions de l'organisateur */}
        {estOrganisateur && (
          <aside className="space-y-4">
            <section className="space-y-3 rounded-3xl bg-encre p-6 text-creme">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-orange">Actions</p>

              {statut === 'brouillon' && (
                <Bouton type="button" onClick={publier} enCours={enCours === 'publier'}><Send size={18} /> Publier</Bouton>
              )}
              {['brouillon', 'publie', 'en_cours'].includes(statut) && (
                <Link to={`/evenements/${id}/modifier`}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl bg-creme font-medium text-encre hover:bg-white">
                  <Pencil size={18} /> Modifier
                </Link>
              )}
              {evenement.jeton_public && evenement.visibilite === 'lien' && statut !== 'brouillon' && (
                <Bouton type="button" variante="secondaire" onClick={copierLien}><Copy size={18} /> Copier le lien public</Bouton>
              )}
              {statut === 'brouillon' && evenement.role === 'organisateur' && (
                <Bouton type="button" variante="danger" onClick={() => setSuppression(true)}><Trash2 size={18} /> Supprimer le brouillon</Bouton>
              )}

              {/* Annulation : un petit formulaire s'ouvre pour écrire le motif */}
              {['publie', 'en_cours'].includes(statut) && !annulation && (
                <button onClick={() => setAnnulation(true)} className="w-full cursor-pointer pt-2 text-sm text-creme/70 underline hover:text-creme">
                  Annuler l'événement
                </button>
              )}
              {annulation && (
                <form onSubmit={annuler} noValidate className="space-y-3 rounded-2xl bg-creme p-4 text-encre">
                  <Champ label="Motif (envoyé aux invités)" name="motif" placeholder="Il va pleuvoir…"
                    value={motif} onChange={(e) => setMotif(e.target.value)} erreur={erreurMotif} />
                  <Bouton variante="danger" enCours={enCours === 'annuler'}>Confirmer l'annulation</Bouton>
                  <button type="button" onClick={() => setAnnulation(false)} className="w-full cursor-pointer text-sm underline">Garder l'événement</button>
                </form>
              )}
            </section>

            <CoOrganisateurs evenementId={id} liste={evenement.co_organisateurs} peutGerer={evenement.role === 'organisateur'} />
          </aside>
        )}
      </div>

      <FenetreConfirmation
        ouverte={suppression}
        titre="Supprimer ce brouillon ?"
        texte={`« ${evenement.titre} » disparaîtra de vos événements.`}
        libelle="Supprimer"
        enCours={enCours === 'supprimer'}
        onConfirmer={supprimer}
        onAnnuler={() => setSuppression(false)}
      />
    </MiseEnPageApp>
  )
}

export default EvenementDetail
