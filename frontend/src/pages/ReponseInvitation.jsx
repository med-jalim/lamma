import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CalendarDays, CalendarPlus, Check, ExternalLink, HelpCircle, MapPin, X } from 'lucide-react'
import api from '../api/client'
import { erreursDesChamps, messageGeneral } from '../api/erreurs'
import { useAuth } from '../context/AuthContext'
import Logo from '../components/Logo'
import Alerte from '../components/Alerte'
import Bouton from '../components/Bouton'
import Champ from '../components/Champ'
import ChoixNombre from '../components/ChoixNombre'
import { dateLongue } from '../utils/dates'
import { reponses } from '../utils/invitations'
import { SqueletteEvenementSombre } from '../components/Squelettes'
import Seo from '../components/Seo'

// Les trois réponses possibles (INV-02)
const choix = [
  { valeur: 'confirmee', libelle: 'Je viens', Icone: Check },
  { valeur: 'peut_etre', libelle: 'Peut-être', Icone: HelpCircle },
  { valeur: 'declinee', libelle: 'Je ne viens pas', Icone: X },
]

// Le message affiché après la réponse, selon ce que le serveur a enregistré
const confirmations = {
  confirmee: 'C\'est noté, vous venez ! Vous pouvez changer d\'avis ici à tout moment.',
  peut_etre: 'C\'est noté : peut-être. Revenez confirmer quand vous saurez.',
  declinee: 'C\'est noté, vous ne venez pas. Merci d\'avoir prévenu.',
  liste_attente: 'C\'est complet pour l\'instant : vous êtes sur la liste d\'attente. Nous vous écrirons dès qu\'une place se libère.',
}

/*
  INV-03 : page personnelle d'un invité (/invitation/:jeton), ouverte depuis l'e-mail, SANS compte.
  Les boutons de l'e-mail ajoutent ?reponse=... : la réponse est déjà cochée, l'invité n'a qu'à confirmer.
*/
function ReponseInvitation() {
  const { jeton } = useParams()
  const [parametres, setParametres] = useSearchParams()
  // Le choix du bouton de l'e-mail (?reponse=...) est lu UNE seule fois, à l'ouverture.
  // Ensuite on l'efface de l'adresse : sinon, après un rafraîchissement, il cacherait la réponse enregistrée.
  const [reponseDuLien] = useState(() => parametres.get('reponse'))
  const { utilisateur } = useAuth()

  const [donnees, setDonnees] = useState(null) // { evenement, invitation, peut_repondre, a_un_compte }
  const [introuvable, setIntrouvable] = useState(false)
  const [formulaire, setFormulaire] = useState({ reponse: '', nb_accompagnants: 0, regime: '' })
  const [erreurs, setErreurs] = useState({})
  const [message, setMessage] = useState('')
  const [enregistree, setEnregistree] = useState(false) // vrai juste après l'envoi
  const [enCours, setEnCours] = useState(false)

  useEffect(() => {
    api.get(`/invitations/${jeton}`)
      .then(({ data }) => {
        setDonnees(data)
        // Réponse cochée : celle du bouton de l'e-mail, sinon la réponse déjà enregistrée
        const depuisEmail = reponseDuLien
        const dejaDonnee = data.invitation.statut === 'liste_attente' ? 'confirmee' : data.invitation.statut
        setFormulaire({
          reponse: choix.some((c) => c.valeur === depuisEmail) ? depuisEmail : (dejaDonnee === 'sans_reponse' ? '' : dejaDonnee),
          nb_accompagnants: data.invitation.nb_accompagnants,
          regime: data.invitation.regime ?? '',
        })
        setParametres({}, { replace: true }) // l'adresse redevient /invitation/:jeton
      })
      .catch(() => setIntrouvable(true))
  }, [jeton, reponseDuLien, setParametres])

  async function envoyer(e) {
    e.preventDefault()
    setErreurs({})
    setMessage('')
    if (!formulaire.reponse) {
      setErreurs({ reponse: 'Choisissez une réponse.' })
      return
    }
    setEnCours(true)
    try {
      const { data } = await api.put(`/invitations/${jeton}`, formulaire)
      setDonnees(data)
      setEnregistree(true)
    } catch (erreur) {
      setErreurs(erreursDesChamps(erreur))
      setMessage(messageGeneral(erreur))
    } finally {
      setEnCours(false)
    }
  }

  function modifier(nom, valeur) {
    setFormulaire({ ...formulaire, [nom]: valeur })
    setEnregistree(false)
  }

  const evenement = donnees?.evenement
  const vient = ['confirmee', 'peut_etre'].includes(formulaire.reponse)

  return (
    <div className="min-h-screen p-3">
      <Seo titre="Votre invitation" prive />
      <div className="mx-auto max-w-3xl space-y-3">
        {/* L'événement, sur fond sombre (comme la page publique) */}
        <div className="overflow-hidden rounded-[2rem] bg-encre text-creme">
          {/* EVT-01 : l'image de couverture choisie par l'organisateur */}
          {evenement?.couverture && <img src={evenement.couverture} alt="" className="aspect-[5/2] w-full object-cover" />}
          <div className="p-8 sm:p-12">
          <Logo forme="horizontal" className="h-7 brightness-0 invert" />

          {introuvable && <p className="mt-16 font-titre text-4xl">Ce lien d'invitation n'existe pas ou n'est plus actif.</p>}
          {!evenement && !introuvable && <SqueletteEvenementSombre />}

          {evenement && (
            <div className="apparaitre mt-12">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-orange">
                {evenement.organisateur} vous invite · {evenement.categorie.libelle}
              </p>
              <h1 className="mt-4 font-titre text-5xl leading-tight sm:text-6xl">{evenement.titre}</h1>
              <div className="mt-8 space-y-3 text-lg">
                <p className="flex items-start gap-3">
                  <CalendarDays className="mt-1 shrink-0 text-orange" />
                  <span>
                    {dateLongue(evenement.date_debut)}
                    {/* EVT-11 : un simple lien suffit ici, le jeton de l'adresse remplace la connexion */}
                    {evenement.date_debut && (
                      <a href={`${import.meta.env.VITE_API_URL}/invitations/${jeton}/ics`}
                        className="mt-1 flex w-fit items-center gap-1 text-base text-orange hover:underline">
                        <CalendarPlus size={15} /> Ajouter à mon agenda
                      </a>
                    )}
                  </span>
                </p>
                <p className="flex items-start gap-3">
                  <MapPin className="mt-1 shrink-0 text-orange" />
                  <span>
                    {evenement.lieu_nom}
                    {evenement.lieu_adresse && <span className="block text-base text-creme/60">{evenement.lieu_adresse}</span>}
                    {evenement.lien_carte && (
                      <a href={evenement.lien_carte} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-base text-orange hover:underline">
                        Voir sur la carte <ExternalLink size={14} />
                      </a>
                    )}
                  </span>
                </p>
              </div>
              {evenement.description && <p className="mt-8 whitespace-pre-line leading-relaxed text-creme/80">{evenement.description}</p>}
            </div>
          )}
          </div>
        </div>

        {/* La réponse, sur fond clair */}
        {donnees && (
          <div className="rounded-[2rem] bg-creme p-8 sm:p-12">
            {evenement.statut === 'annule' && <Alerte type="erreur">Événement annulé : {evenement.motif_annulation}</Alerte>}
            {evenement.statut === 'termine' && <Alerte type="info">Cet événement est terminé.</Alerte>}

            {donnees.peut_repondre && (
              <form onSubmit={envoyer} noValidate>
                <fieldset>
                  <legend className="font-titre text-3xl">Vous venez ?</legend>
                  <p className="mt-1 text-sm text-encre/60">
                    Réponse pour {donnees.invitation.email}
                    {donnees.invitation.statut !== 'sans_reponse' && (
                      <> · réponse enregistrée : <strong className="text-encre">{reponses[donnees.invitation.statut].libelle}</strong></>
                    )}
                  </p>

                  <div className="mt-5 grid gap-2 sm:grid-cols-3" aria-describedby={erreurs.reponse ? 'reponse-erreur' : undefined}>
                    {choix.map(({ valeur, libelle, Icone }) => (
                      <label key={valeur}
                        className={`flex h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 font-medium transition-colors
                          has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange
                          ${formulaire.reponse === valeur ? 'border-encre bg-encre text-creme' : 'border-encre/10 hover:border-encre/30'}`}>
                        <input type="radio" name="reponse" value={valeur} checked={formulaire.reponse === valeur}
                          onChange={() => modifier('reponse', valeur)} className="sr-only" />
                        <Icone size={18} /> {libelle}
                      </label>
                    ))}
                  </div>
                  {erreurs.reponse && <p id="reponse-erreur" className="apparaitre mt-1.5 text-sm text-grenade">{erreurs.reponse}</p>}
                </fieldset>

                {/* INV-04 et INV-05 : seulement si on vient (ou peut-être) */}
                {vient && (
                  <div className="apparaitre mt-6 space-y-5">
                    {evenement.max_accompagnants > 0 && (
                      <ChoixNombre label={`Accompagnants (jusqu'à ${evenement.max_accompagnants})`} valeur={formulaire.nb_accompagnants}
                        min={0} max={evenement.max_accompagnants} onChange={(n) => modifier('nb_accompagnants', n)}
                        erreur={erreurs.nb_accompagnants} />
                    )}
                    <Champ label="Régime alimentaire ou allergies (facultatif)" name="regime" placeholder="Végétarien, sans gluten…"
                      value={formulaire.regime} onChange={(e) => modifier('regime', e.target.value)} erreur={erreurs.regime} maxLength={255} />
                  </div>
                )}

                {message && <div className="mt-5"><Alerte type="erreur">{message}</Alerte></div>}
                {enregistree && (
                  <div className="mt-5">
                    <Alerte type={donnees.invitation.statut === 'liste_attente' ? 'info' : 'succes'}>
                      {confirmations[donnees.invitation.statut]}
                    </Alerte>
                  </div>
                )}

                <div className="mt-6">
                  <Bouton enCours={enCours}>
                    {donnees.invitation.statut === 'sans_reponse' ? 'Envoyer ma réponse' : 'Modifier ma réponse'}
                  </Bouton>
                </div>
              </form>
            )}

            {/* INV-03 : après la réponse, on propose un compte à ceux qui n'en ont pas */}
            {enregistree && !donnees.a_un_compte && !utilisateur && (
              <div className="apparaitre mt-8 rounded-2xl bg-menthe-pale p-5">
                <p className="font-medium">Gardez toutes vos invitations au même endroit.</p>
                <p className="mt-1 text-sm text-encre/70">Avec un compte Lamma, vous retrouvez vos événements et vous pouvez organiser les vôtres.</p>
                <Link to={`/inscription?email=${encodeURIComponent(donnees.invitation.email)}`}
                  className="mt-3 inline-block font-medium text-menthe underline-offset-4 hover:underline">
                  Créer mon compte
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default ReponseInvitation
