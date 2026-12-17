import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { erreursDesChamps, messageGeneral } from '../api/erreurs'
import MiseEnPageCompte from '../components/MiseEnPageCompte'
import Champ from '../components/Champ'
import ChampMotDePasse from '../components/ChampMotDePasse'
import Bouton from '../components/Bouton'
import Alerte from '../components/Alerte'
import BoutonRenvoyerLien from '../components/BoutonRenvoyerLien'
import Seo from '../components/Seo'

// Messages affichés quand on arrive depuis un lien de l'e-mail (?verification=... dans l'adresse)
const messagesVerification = {
  reussie: { type: 'succes', texte: 'Adresse vérifiée ! Vous pouvez maintenant vous connecter.' },
  deja_faite: { type: 'info', texte: 'Votre adresse est déjà vérifiée. Connectez-vous.' },
  expiree: { type: 'info', texte: 'Ce lien avait expiré : nous venons de vous en envoyer un nouveau.' },
  invalide: { type: 'erreur', texte: 'Ce lien n\'est pas valide. Demandez un nouveau lien ci-dessous.' },
}

// AUT-03 : page de connexion
function Connexion() {
  const { connexion } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [parametres] = useSearchParams()

  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [seSouvenir, setSeSouvenir] = useState(false)

  const [enCours, setEnCours] = useState(false)
  const [erreurs, setErreurs] = useState({})     // erreurs sous chaque champ
  const [message, setMessage] = useState('')     // erreur générale
  const [nonVerifie, setNonVerifie] = useState(false)

  const verification = messagesVerification[parametres.get('verification')]
  const premiereConnexion = parametres.get('verification') === 'reussie'
  const aUneErreur = message || nonVerifie || Object.keys(erreurs).length > 0
  const motDePasseChange = parametres.get('reinitialise') === '1'

  async function envoyer(evenement) {
    evenement.preventDefault() // le navigateur ne recharge pas la page
    setEnCours(true)
    setErreurs({})
    setMessage('')
    setNonVerifie(false)

    try {
      await connexion(email, motDePasse, seSouvenir)
      // Connecté : retour à la page demandée (ex. le lien d'un groupe), sinon le tableau de bord
      navigate(location.state?.retour ?? '/tableau-de-bord')
    } catch (erreur) {
      if (erreur.response?.data?.email_non_verifie) {
        setNonVerifie(true)
      } else {
        setErreurs(erreursDesChamps(erreur))
        setMessage(messageGeneral(erreur))
      }
    } finally {
      setEnCours(false)
    }
  }

  return (
    <MiseEnPageCompte
      titre={premiereConnexion ? 'Bienvenue sur Lamma.' : 'Content de vous revoir.'}
      sousTitre={premiereConnexion
        ? 'Connectez-vous pour créer votre premier événement.'
        : 'Vos événements, vos invités et vos tâches vous attendent.'}
    >
      <Seo titre="Se connecter" description="Connectez-vous à Lamma pour retrouver vos événements, les réponses de vos invités et vos tâches." chemin="/connexion" />
      {/* Le message de l'e-mail s'efface dès qu'une autre alerte apparaît (pas de vert et de rouge en même temps) */}
      {verification && !aUneErreur && <Alerte type={verification.type}>{verification.texte}</Alerte>}
      {motDePasseChange && <Alerte type="succes">Mot de passe modifié. Connectez-vous avec le nouveau.</Alerte>}
      {message && <Alerte type="erreur">{message}</Alerte>}
      {nonVerifie && (
        <Alerte type="info">
          Vérifiez d'abord votre adresse grâce au lien reçu par e-mail.{' '}
          <BoutonRenvoyerLien email={email} />
        </Alerte>
      )}

      <form onSubmit={envoyer} noValidate className="space-y-5">
        <Champ
          label="E-mail" name="email" type="email" autoComplete="email" placeholder="vous@exemple.ma"
          value={email} onChange={(e) => setEmail(e.target.value)} erreur={erreurs.email} required
        />

        <div>
          <ChampMotDePasse
            label="Mot de passe" name="password" autoComplete="current-password"
            value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} erreur={erreurs.password} required
          />
          <div className="mt-3 flex items-center justify-between text-sm">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox" checked={seSouvenir} onChange={(e) => setSeSouvenir(e.target.checked)}
                className="h-5 w-5 cursor-pointer accent-menthe"
              />
              Se souvenir de moi
            </label>
            <Link to="/mot-de-passe-oublie" className="font-medium text-menthe underline-offset-4 hover:underline">
              Mot de passe oublié ?
            </Link>
          </div>
        </div>

        <Bouton enCours={enCours}>Se connecter</Bouton>
      </form>

      <p className="mt-8 text-center text-sm text-encre/70">
        Pas encore de compte ?{' '}
        <Link to="/inscription" className="font-medium text-encre underline decoration-orange decoration-2 underline-offset-4">
          Créer un compte
        </Link>
      </p>
    </MiseEnPageCompte>
  )
}

export default Connexion
