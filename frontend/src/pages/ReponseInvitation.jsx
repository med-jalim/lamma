import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, CalendarDays, CalendarPlus, ExternalLink, MapPin } from 'lucide-react'
import api from '../api/client'
import { erreursDesChamps, messageGeneral } from '../api/erreurs'
import { useAuth } from '../context/AuthContext'
import Alerte from '../components/Alerte'
import Seo from '../components/Seo'
import CarteReponse from '../components/invitation/CarteReponse'
import MiseEnPageInvitation from '../components/invitation/MiseEnPageInvitation'
import { SqueletteEvenementSombre } from '../components/Squelettes'
import { dateLongue } from '../utils/dates'

const REPONSES_POSSIBLES = ['confirmee', 'peut_etre', 'declinee']

// Ce qui est enregistré sur le serveur → ce qui est choisi à l'écran
function reponseEnregistree(invitation) {
  const choix = { sans_reponse: '', liste_attente: 'confirmee' } // en liste d'attente, la personne a bien dit « je viens »
  return {
    reponse: choix[invitation.statut] ?? invitation.statut,
    nb_accompagnants: invitation.nb_accompagnants,
    regime: invitation.regime ?? '',
  }
}

// Le premier message d'un champ refusé, sinon le message général
function texteErreur(erreur) {
  return Object.values(erreursDesChamps(erreur))[0] ?? messageGeneral(erreur)
}

/*
  INV-03 : page personnelle d'un invité (/invitation/:jeton), ouverte depuis l'e-mail, SANS compte.
  Un seul geste suffit :
  - les boutons de l'e-mail ajoutent ?reponse=... : la réponse est enregistrée dès l'ouverture ;
  - sur la page, toucher une réponse l'enregistre tout de suite.
*/
function ReponseInvitation() {
  const { jeton } = useParams()
  const [parametres, setParametres] = useSearchParams()
  // Lu UNE seule fois, puis effacé de l'adresse : rafraîchir la page ne renvoie pas une ancienne réponse
  const [reponseDuLien] = useState(() => parametres.get('reponse'))
  const { utilisateur } = useAuth()

  const [donnees, setDonnees] = useState(null) // { evenement, invitation, peut_repondre, a_un_compte }
  const [introuvable, setIntrouvable] = useState(false)
  const [reponse, setReponse] = useState(null)  // { reponse, nb_accompagnants, regime }
  const [etat, setEtat] = useState(null)        // null, 'envoi' ou 'ok'
  const [erreur, setErreur] = useState('')
  const minuterie = useRef(null)
  const dernierEnvoi = useRef(0) // numéro du dernier envoi : une vieille réponse du serveur est ignorée

  useEffect(() => {
    async function charger() {
      let data
      try {
        data = (await api.get(`/invitations/${jeton}`)).data
      } catch {
        setIntrouvable(true)
        return
      }

      // Arrivé par un bouton de l'e-mail : on enregistre sa réponse, si elle est nouvelle
      const actuelle = reponseEnregistree(data.invitation)
      if (data.peut_repondre && REPONSES_POSSIBLES.includes(reponseDuLien) && reponseDuLien !== actuelle.reponse) {
        try {
          data = (await api.put(`/invitations/${jeton}`, { ...actuelle, reponse: reponseDuLien })).data
          setEtat('ok')
        } catch (e) {
          setErreur(texteErreur(e))
        }
      }
      setDonnees(data)
      setReponse(reponseEnregistree(data.invitation))
      setParametres({}, { replace: true }) // l'adresse redevient /invitation/:jeton
    }
    charger()
  }, [jeton, reponseDuLien, setParametres])

  // L'écran change tout de suite ; l'envoi part après « delai » (annulé si un autre changement arrive avant)
  function repondre(changement, delai = 0) {
    const nouvelle = { ...reponse, ...changement }
    setReponse(nouvelle)
    setErreur('')
    setEtat('envoi')
    clearTimeout(minuterie.current)
    minuterie.current = setTimeout(() => enregistrer(nouvelle), delai)
  }

  async function enregistrer(nouvelle) {
    dernierEnvoi.current += 1
    const numero = dernierEnvoi.current
    try {
      const { data } = await api.put(`/invitations/${jeton}`, nouvelle)
      if (numero !== dernierEnvoi.current) return
      setDonnees(data)
      setEtat('ok')
    } catch (e) {
      if (numero !== dernierEnvoi.current) return
      setErreur(texteErreur(e))
      setEtat(null)
      // On remontre ce qui est vraiment enregistré, pour ne pas laisser croire que le changement a marché
      api.get(`/invitations/${jeton}`)
        .then(({ data }) => { setDonnees(data); setReponse(reponseEnregistree(data.invitation)) })
        .catch(() => {})
    }
  }

  const evenement = donnees?.evenement
  const statut = donnees?.invitation.statut
  const classeBoutonClair = 'flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-encre/15 px-4 font-medium hover:border-encre/40'
  const classeBoutonCompte = 'mt-4 flex h-12 w-full items-center justify-center rounded-xl bg-encre px-5 font-medium text-creme hover:bg-encre/90 sm:w-fit'

  return (
    <MiseEnPageInvitation>
      <Seo titre="Votre invitation" prive />
      <div className="space-y-3">
        {/* L'événement : l'essentiel seulement (quoi, quand, où), pour que la réponse soit visible sans défiler */}
        <div className="overflow-hidden rounded-3xl bg-encre text-creme">
          {/* EVT-01 : l'image de couverture choisie par l'organisateur */}
          {evenement?.couverture && <img src={evenement.couverture} alt="" className="aspect-[5/2] w-full object-cover" />}
          <div className="p-6 sm:p-10">
            {introuvable && (
              <>
                <h1 className="text-balance font-titre text-3xl">Ce lien d'invitation n'existe pas ou n'est plus actif.</h1>
                <p className="mt-3 text-creme/70">Demandez à la personne qui vous a invité de vous renvoyer une invitation.</p>
              </>
            )}
            {!evenement && !introuvable && <SqueletteEvenementSombre />}

            {evenement && (
              <div className="apparaitre">
                <p className="text-sm font-medium text-orange">{evenement.organisateur} vous invite · {evenement.categorie.libelle}</p>
                <h1 className="mt-2 text-balance break-words font-titre text-4xl leading-tight sm:text-5xl">{evenement.titre}</h1>
                <div className="mt-5 space-y-3">
                  <p className="flex items-start gap-3">
                    <CalendarDays size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-orange" />
                    {dateLongue(evenement.date_debut)}
                  </p>
                  <div className="flex items-start gap-3">
                    <MapPin size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-orange" />
                    <div className="min-w-0">
                      {evenement.lieu_nom ?? 'Lieu à définir'}
                      {evenement.lieu_adresse && <span className="block text-sm text-creme/70">{evenement.lieu_adresse}</span>}
                      {evenement.lien_carte && (
                        <a href={evenement.lien_carte} target="_blank" rel="noreferrer" className="flex w-fit items-center gap-1 py-1 text-sm text-orange hover:underline">
                          Voir sur la carte <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {donnees && (
          <div className="rounded-3xl bg-creme p-5 sm:p-10">
            {evenement.statut === 'annule' && <Alerte type="erreur">Événement annulé : {evenement.motif_annulation}</Alerte>}
            {evenement.statut === 'termine' && <Alerte type="info">Cet événement est terminé.</Alerte>}

            {donnees.peut_repondre && (
              <CarteReponse statut={statut} reponse={reponse} maxAccompagnants={evenement.max_accompagnants}
                etat={etat} erreur={erreur} onRepondre={repondre} />
            )}

            {/* La suite : l'agenda si on vient, et la page de l'événement si on est connecté avec la même adresse */}
            <div className="mt-5 flex flex-col gap-2 empty:hidden sm:flex-row">
              {donnees.peut_repondre && ['confirmee', 'peut_etre'].includes(statut) && evenement.date_debut && (
                <a href={`${import.meta.env.VITE_API_URL}/invitations/${jeton}/ics`} className={classeBoutonClair}>
                  <CalendarPlus size={18} aria-hidden="true" /> Ajouter à mon agenda
                </a>
              )}
              {utilisateur?.email === donnees.invitation.email && (
                <Link to={`/evenements/${evenement.id}`} className={classeBoutonClair}>
                  Voir l'événement <ArrowRight size={18} aria-hidden="true" />
                </Link>
              )}
            </div>
            <p className="mt-5 break-words text-sm text-encre/60">Invitation envoyée à {donnees.invitation.email}</p>
          </div>
        )}

        {evenement?.description && (
          <section className="rounded-3xl bg-creme p-5 sm:p-10">
            <h2 className="font-titre text-2xl">Le mot de {evenement.organisateur}</h2>
            <p className="mt-2 whitespace-pre-line break-words leading-relaxed text-encre/80">{evenement.description}</p>
          </section>
        )}

        {/* INV-03 : après la réponse, on propose un compte (ou la connexion) pour retrouver l'événement */}
        {donnees && statut !== 'sans_reponse' && !utilisateur && (
          <section className="apparaitre rounded-3xl bg-menthe/10 p-5 sm:p-10">
            <h2 className="font-titre text-2xl">Suivez l'événement sur Lamma</h2>
            <p className="mt-1 text-pretty text-encre/70">Les tâches, les messages et les photos, au même endroit que toutes vos invitations.</p>
            {donnees.a_un_compte ? (
              <Link to="/connexion" state={{ retour: `/evenements/${evenement.id}` }} className={classeBoutonCompte}>Se connecter</Link>
            ) : (
              <Link to={`/inscription?email=${encodeURIComponent(donnees.invitation.email)}`} className={classeBoutonCompte}>Créer mon compte gratuit</Link>
            )}
          </section>
        )}
      </div>
    </MiseEnPageInvitation>
  )
}

export default ReponseInvitation
