import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Flag, Images, MessageCircle, Wallet, CalendarPlus, Copy, CopyPlus, ImagePlus, ExternalLink, FileText, ListChecks, Lock, MapPin, Pencil, Send, Users, Vote } from 'lucide-react'
import api from '../api/client'
import { erreursDesChamps, messageGeneral } from '../api/erreurs'
import MiseEnPageApp from '../components/MiseEnPageApp'
import IconeCategorie from '../components/IconeCategorie'
import BadgeStatut from '../components/BadgeStatut'
import Bouton from '../components/Bouton'
import Alerte from '../components/Alerte'
import Champ from '../components/Champ'
import CoOrganisateurs from '../components/CoOrganisateurs'
import ParticiperAuGroupe from '../components/evenement/ParticiperAuGroupe'
import Invites from '../components/evenement/Invites'
import Taches from '../components/evenement/Taches'
import Budget from '../components/budget/Budget'
import Album from '../components/album/Album'
import Sondages from '../components/sondage/Sondages'
import Conversation from '../components/echanges/Conversation'
import ChoixCouverture from '../components/evenement/ChoixCouverture'
import FenetreDuplication from '../components/evenement/FenetreDuplication'
import FenetreSignalement from '../components/evenement/FenetreSignalement'
import FenetreConfirmation from '../components/FenetreConfirmation'
import { SqueletteDetailEvenement } from '../components/Squelettes'
import { reponses } from '../utils/invitations'
import { dateLongue, tempsRestant } from '../utils/dates'
import { pluriel } from '../utils/pluriel'
import { telechargerDepuisApi } from '../utils/fichiers'

// Le style d'un lien qui ressemble à un bouton secondaire (clair, avec une bordure)
const classeLienSecondaire = 'flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-encre/10 bg-white/60 px-5 font-medium hover:border-encre/30'

// Sur téléphone, les onglets défilent : celui qui vient de s'ouvrir glisse jusqu'à être visible en entier
function montrerOnglet(bouton) {
  const barre = bouton?.parentElement
  barre?.scrollTo({ left: bouton.offsetLeft - barre.offsetLeft - 48 })
}

/*
  Page de détail d'un événement, avec les actions de l'organisateur (EVT-03 à EVT-07).
  En haut : un résumé (titre, date, lieu, places) et les boutons d'action.
  En dessous : des onglets (Invités, Tâches, Sondages, Budget, Échanges, Album, Détails) pour ne pas tout empiler sur une seule longue page.

  key={id} : quand on passe d'un événement à un autre (par exemple vers une copie), React repart
  d'une page neuve, sans garder les messages ni les fenêtres de l'événement précédent.
*/
function EvenementDetail() {
  const { id } = useParams()
  return <PageEvenement key={id} />
}

function PageEvenement() {
  const { id } = useParams()
  // Un message envoyé par la page précédente (ex. « Copie créée en brouillon. » après une duplication)
  const { state } = useLocation()
  const navigate = useNavigate()
  // L'onglet ouvert est gardé dans l'adresse (?onglet=taches) : il reste ouvert si on recharge la page
  const [parametres, setParametres] = useSearchParams()

  const [evenement, setEvenement] = useState(null)
  const [message, setMessage] = useState(state?.message ? { type: 'succes', texte: state.message } : null) // { type, texte } affiché en haut
  const [enCours, setEnCours] = useState('')          // nom de l'action en cours d'envoi
  const [annulation, setAnnulation] = useState(false) // formulaire d'annulation ouvert ?
  const [motif, setMotif] = useState('')
  const [erreurMotif, setErreurMotif] = useState('')
  const [suppression, setSuppression] = useState(false) // fenêtre « Supprimer ce brouillon ? » ouverte ?
  const [choixCouverture, setChoixCouverture] = useState(false) // fenêtre de la couverture (EVT-01) ouverte ?
  const [duplication, setDuplication] = useState(false)          // fenêtre « Dupliquer » (EVT-10) ouverte ?
  const [signalement, setSignalement] = useState(false)          // fenêtre « Signaler » (ADM-02) ouverte ?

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
      setMessage({
        type: 'succes',
        texte: evenement.groupe
          ? `Événement publié ! Les membres de « ${evenement.groupe.nom} » sont prévenus.`
          : 'Événement publié ! Vous pouvez maintenant inviter vos proches.',
      })
      ouvrirOnglet('invites')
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

  // EVT-11 : télécharger le fichier .ics (l'API demande le jeton de connexion, d'où telechargerDepuisApi)
  async function ajouterAMonAgenda() {
    try {
      await telechargerDepuisApi(`/evenements/${id}/ics`, 'lamma-evenement.ics')
    } catch (erreur) {
      setMessage({ type: 'erreur', texte: messageGeneral(erreur) })
    }
  }

  // replace : changer d'onglet n'ajoute pas une page à l'historique (le bouton « retour » reste simple)
  function ouvrirOnglet(cle) {
    setParametres({ onglet: cle }, { replace: true })
  }

  if (!evenement) {
    return <MiseEnPageApp><SqueletteDetailEvenement /></MiseEnPageApp>
  }
  const estOrganisateur = evenement.role !== 'invite'
  const statut = evenement.statut
  const modifiable = ['brouillon', 'publie', 'en_cours'].includes(statut)
  const restant = ['publie', 'en_cours'].includes(statut) ? tempsRestant(evenement.date_debut) : null

  // Le budget est partagé entre les organisateurs et les invités qui ont confirmé leur venue (règle C3)
  const participeAuBudget = estOrganisateur || evenement.mon_invitation?.statut === 'confirmee'

  // EVT-02 : un membre du groupe qui n'a pas encore répondu voit l'événement, mais pas les échanges ni l'album
  const participe = estOrganisateur || Boolean(evenement.mon_invitation)

  // Les onglets : un invité ne voit pas la liste des invités
  const onglets = [
    estOrganisateur && { cle: 'invites', libelle: 'Invités', Icone: Users },
    { cle: 'taches', libelle: 'Tâches', Icone: ListChecks },
    statut !== 'brouillon' && { cle: 'sondages', libelle: 'Sondages', Icone: Vote },
    participeAuBudget && statut !== 'brouillon' && { cle: 'budget', libelle: 'Budget', Icone: Wallet },
    participe && statut !== 'brouillon' && { cle: 'echanges', libelle: 'Échanges', Icone: MessageCircle },
    participe && statut !== 'brouillon' && { cle: 'album', libelle: 'Album', Icone: Images },
    { cle: 'details', libelle: 'Détails', Icone: FileText },
  ].filter(Boolean)
  // Par défaut : les invités pour un organisateur (sauf un brouillon, qu'on ne peut pas encore partager), sinon les tâches
  const ongletParDefaut = estOrganisateur && statut !== 'brouillon' ? 'invites' : 'taches'
  const onglet = onglets.some((o) => o.cle === parametres.get('onglet')) ? parametres.get('onglet') : ongletParDefaut

  return (
    <MiseEnPageApp>
      <Link to="/evenements" className="inline-flex items-center gap-2 text-sm font-medium text-menthe hover:underline">
        <ArrowLeft size={16} /> Mes événements
      </Link>

      <div className="mt-4 space-y-3">
        {message && <Alerte type={message.type}>{message.texte}</Alerte>}
        {statut === 'annule' && <Alerte type="erreur">Événement annulé : {evenement.motif_annulation}</Alerte>}
      </div>

      {/* Le résumé de l'événement, avec les actions à droite (en dessous sur téléphone) */}
      <header className="mt-4 overflow-hidden rounded-3xl bg-creme">
        {/* EVT-01 : l'image de couverture, ou un emplacement pour l'ajouter */}
        {evenement.couverture && (
          <div className="relative">
            <img src={evenement.couverture} alt="" className="aspect-[3/1] w-full object-cover sm:aspect-[4/1]" />
            {estOrganisateur && modifiable && (
              <button type="button" onClick={() => setChoixCouverture(true)}
                className="absolute right-3 top-3 flex cursor-pointer items-center gap-1.5 rounded-xl bg-creme/90 px-3 py-2 text-sm font-medium backdrop-blur hover:bg-creme">
                <ImagePlus size={16} /> Changer la couverture
              </button>
            )}
          </div>
        )}
        {!evenement.couverture && estOrganisateur && modifiable && (
          <button type="button" onClick={() => setChoixCouverture(true)}
            className="m-3 mb-0 flex h-14 w-[calc(100%-1.5rem)] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-encre/15 text-sm font-medium text-encre/60 hover:border-encre/30 hover:text-encre">
            <ImagePlus size={18} /> Ajouter une image de couverture
          </button>
        )}

        <div className="p-6 sm:p-8 lg:flex lg:items-start lg:gap-10">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-sm font-medium text-menthe">
              <IconeCategorie nom={evenement.categorie.icone} taille={16} /> {evenement.categorie.libelle}
            </span>
            <BadgeStatut statut={statut} />
            {restant && <span className="rounded-full bg-orange/15 px-3 py-1 text-xs font-medium text-orange-fonce">{restant}</span>}
          </div>

          <h1 className="mt-3 text-balance font-titre text-4xl leading-tight sm:text-5xl">{evenement.titre}</h1>

          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            <li className="flex items-start gap-3">
              <CalendarDays size={20} className="mt-0.5 shrink-0 text-orange" />
              <span>
                <span className="block first-letter:uppercase">{dateLongue(evenement.date_debut)}</span>
                {evenement.date_debut && (
                  <button type="button" onClick={ajouterAMonAgenda}
                    className="mt-0.5 inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-menthe hover:underline">
                    <CalendarPlus size={14} /> Ajouter à mon agenda
                  </button>
                )}
              </span>
            </li>
            <li className="flex items-start gap-3">
              <MapPin size={20} className="mt-0.5 shrink-0 text-orange" />
              <span className="min-w-0">
                {evenement.lieu_nom ?? 'Lieu à définir'}
                {evenement.lieu_adresse && <span className="block text-sm text-encre/60">{evenement.lieu_adresse}</span>}
                {evenement.lien_carte && (
                  <a href={evenement.lien_carte} target="_blank" rel="noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 text-sm font-medium text-menthe hover:underline">
                    Voir sur la carte <ExternalLink size={13} />
                  </a>
                )}
              </span>
            </li>
            <li className="flex items-start gap-3">
              <Users size={20} className="mt-0.5 shrink-0 text-orange" />
              <span>
                {pluriel(evenement.places_occupees, 'place confirmée', 'places confirmées')}
                {evenement.capacite ? ` sur ${evenement.capacite}` : ''}
                {evenement.max_accompagnants > 0 && (
                  <span className="block text-sm text-encre/60">
                    Chaque invité peut venir avec {pluriel(evenement.max_accompagnants, 'personne', 'personnes')}
                  </span>
                )}
              </span>
            </li>
            {evenement.groupe && (
              <li className="flex items-start gap-3">
                <Lock size={20} className="mt-0.5 shrink-0 text-orange" />
                <span className="min-w-0 break-words">Réservé à « {evenement.groupe.nom} »</span>
              </li>
            )}
          </ul>
        </div>

        {/* Les actions de l'organisateur : le bouton orange est l'étape suivante la plus utile */}
        {estOrganisateur && (
          <div className="mt-6 flex flex-col gap-2 border-t border-encre/10 pt-6 lg:mt-0 lg:w-60 lg:shrink-0 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            {statut === 'brouillon' && (
              <Bouton type="button" onClick={publier} enCours={enCours === 'publier'}><Send size={18} /> Publier</Bouton>
            )}
            {statut !== 'brouillon' && evenement.jeton_public && evenement.visibilite === 'lien' && (
              <Bouton type="button" onClick={copierLien}><Copy size={18} /> Copier le lien</Bouton>
            )}
            {modifiable && (
              <Link to={`/evenements/${id}/modifier`} className={classeLienSecondaire}>
                <Pencil size={18} /> Modifier
              </Link>
            )}
            {/* EVT-10 : possible même pour un événement terminé (refaire la fête de l'an dernier) */}
            <Bouton type="button" variante="secondaire" onClick={() => setDuplication(true)}>
              <CopyPlus size={18} /> Dupliquer
            </Bouton>

            {/* Les actions qui détruisent restent discrètes, et demandent toujours une confirmation */}
            {statut === 'brouillon' && evenement.role === 'organisateur' && (
              <button type="button" onClick={() => setSuppression(true)}
                className="mt-1 cursor-pointer py-2 text-sm text-encre/60 underline hover:text-grenade">
                Supprimer le brouillon
              </button>
            )}
            {['publie', 'en_cours'].includes(statut) && !annulation && (
              <button type="button" onClick={() => setAnnulation(true)}
                className="mt-1 cursor-pointer py-2 text-sm text-encre/60 underline hover:text-grenade">
                Annuler l'événement
              </button>
            )}
          </div>
        )}
        </div>
      </header>

      {/* Annulation : un petit formulaire s'ouvre sous le résumé pour écrire le motif */}
      {annulation && (
        <form onSubmit={annuler} noValidate className="apparaitre mt-4 rounded-3xl border-2 border-grenade/30 bg-creme p-6">
          <h2 className="font-titre text-2xl">Annuler l'événement</h2>
          <p className="mt-1 text-sm text-encre/70">Le motif est envoyé à tous les invités.</p>
          <div className="mt-4 max-w-xl">
            <Champ label="Motif" name="motif" placeholder="Il va pleuvoir…"
              value={motif} onChange={(e) => setMotif(e.target.value)} erreur={erreurMotif} />
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Bouton variante="danger" enCours={enCours === 'annuler'} pleineLargeur={false}>Confirmer l'annulation</Bouton>
            <Bouton type="button" variante="secondaire" pleineLargeur={false} onClick={() => setAnnulation(false)}>Garder l'événement</Bouton>
          </div>
        </form>
      )}

      {/* Invité connecté : sa réponse, et le lien pour la changer */}
      {evenement.mon_invitation && (
        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-3xl bg-encre p-6 text-creme">
          <p className="flex-1">
            Votre réponse :{' '}
            <span className={`rounded-full px-3 py-1 text-sm font-medium ${reponses[evenement.mon_invitation.statut].couleur}`}>
              {reponses[evenement.mon_invitation.statut].libelle}
            </span>
          </p>
          <Link to={`/invitation/${evenement.mon_invitation.jeton}`}
            className="flex h-12 items-center rounded-xl bg-orange px-5 font-medium text-encre hover:bg-orange-fonce">
            {evenement.mon_invitation.statut === 'sans_reponse' ? 'Répondre' : 'Changer ma réponse'}
          </Link>
        </div>
      )}

      {/* EVT-02 : membre du groupe, pas encore de réponse */}
      {!participe && evenement.groupe && ['publie', 'en_cours'].includes(statut) && (
        <ParticiperAuGroupe evenementId={id} groupe={evenement.groupe} />
      )}

      {/* ADM-02 : un invité peut signaler l'événement à l'équipe Lamma (lien discret, sous sa réponse) */}
      {!estOrganisateur && statut !== 'brouillon' && (
        <>
          <button type="button" onClick={() => setSignalement(true)}
            className="mt-2 inline-flex cursor-pointer items-center gap-1.5 py-2 text-sm text-encre/50 hover:text-grenade">
            <Flag size={14} aria-hidden="true" /> Signaler cet événement
          </button>
          <FenetreSignalement ouverte={signalement} evenementId={id} onFermer={() => setSignalement(false)} />
        </>
      )}

      {/* Les onglets */}
      <nav aria-label="Sections de l'événement" className="mt-8 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-encre/10">
        {onglets.map(({ cle, libelle, Icone }) => (
          <button key={cle} type="button" ref={onglet === cle ? montrerOnglet : null} onClick={() => ouvrirOnglet(cle)} aria-pressed={onglet === cle}
            className={`-mb-px flex cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 font-medium transition-colors
              ${onglet === cle ? 'border-orange text-encre' : 'border-transparent text-encre/55 hover:text-encre'}`}>
            <Icone size={18} /> {libelle}
          </button>
        ))}
      </nav>

      {/*
        Chaque onglet reste dans la page mais caché (hidden) quand il n'est pas ouvert :
        on ne recharge pas les données à chaque clic, et une saisie en cours n'est pas perdue.
      */}
      {estOrganisateur && (
        <div hidden={onglet !== 'invites'}>
          <Invites evenementId={id} groupe={evenement.groupe} peutInviter={['publie', 'en_cours'].includes(statut)}
            onChangement={(places) => setEvenement((avant) => ({ ...avant, places_occupees: places }))} />
        </div>
      )}

      {/* Tâches (module TAC) : pour les organisateurs et les invités */}
      <div hidden={onglet !== 'taches'}>
        <Taches evenementId={id} categorieId={evenement.categorie.id}
          peutPrendre={participe}
          modifiable={modifiable} />
      </div>

      {/* Sondages (module SON) : appliquer un résultat change la date ou le lieu affichés en haut de la page */}
      {onglet === 'sondages' && (
        <Sondages evenementId={id} onEvenementChange={(nouveau) => setEvenement((avant) => ({ ...avant, ...nouveau }))} />
      )}

      {/* Budget partagé (module BUD) : affiché seulement quand l'onglet est ouvert (les chiffres sont chargés à ce moment-là) */}
      {onglet === 'budget' && <Budget evenementId={id} titre={evenement.titre} />}

      {/* Échanges (module COM) : la conversation de l'événement, chargée quand l'onglet est ouvert */}
      {onglet === 'echanges' && (
        <section aria-labelledby="titre-echanges" className="mt-8 max-w-2xl">
          <h2 id="titre-echanges" className="font-titre text-2xl">Échanges</h2>
          <p className="mb-5 mt-1 text-sm text-encre/60">Les messages de tous les participants. Tapez @ pour prévenir quelqu'un par e-mail.</p>
          <Conversation evenementId={id} />
        </section>
      )}

      {/* Album (module MED) : chargé seulement quand l'onglet est ouvert */}
      {onglet === 'album' && <Album evenementId={id} titre={evenement.titre} />}

      <div hidden={onglet !== 'details'} className="mt-8 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section aria-labelledby="titre-description" className="self-start rounded-3xl bg-creme p-6">
          <h2 id="titre-description" className="font-titre text-2xl">Description</h2>
          {evenement.description ? (
            <p className="mt-3 whitespace-pre-line text-pretty leading-relaxed">{evenement.description}</p>
          ) : (
            <p className="mt-3 text-encre/60">
              Pas encore de description.{' '}
              {estOrganisateur && modifiable && (
                <Link to={`/evenements/${id}/modifier`} className="font-medium text-menthe hover:underline">Ajouter un mot pour les invités</Link>
              )}
            </p>
          )}
        </section>

        {estOrganisateur && (
          <CoOrganisateurs evenementId={id} liste={evenement.co_organisateurs} peutGerer={evenement.role === 'organisateur'} />
        )}
      </div>

      {estOrganisateur && (
        <>
          <ChoixCouverture evenement={evenement} ouverte={choixCouverture} onFermer={() => setChoixCouverture(false)}
            onChangement={(nouveau) => setEvenement((avant) => ({ ...avant, couverture: nouveau.couverture }))} />
          <FenetreDuplication evenement={evenement} ouverte={duplication} onFermer={() => setDuplication(false)} />
        </>
      )}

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
