import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import api from '../api/client'
import { erreursDesChamps, messageGeneral } from '../api/erreurs'
import MiseEnPageCompte from '../components/MiseEnPageCompte'
import Champ from '../components/Champ'
import Bouton from '../components/Bouton'
import Alerte from '../components/Alerte'
import Seo from '../components/Seo'

// AUT-04, étape 1 : demander le lien de réinitialisation
function MotDePasseOublie() {
  const [email, setEmail] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [erreurs, setErreurs] = useState({})
  const [message, setMessage] = useState('')
  const [envoye, setEnvoye] = useState(false)

  async function envoyer(evenement) {
    evenement.preventDefault()
    setEnCours(true)
    setErreurs({})
    setMessage('')

    try {
      await api.post('/mot-de-passe/oublie', { email })
      setEnvoye(true)
    } catch (erreur) {
      setErreurs(erreursDesChamps(erreur))
      setMessage(messageGeneral(erreur))
    } finally {
      setEnCours(false)
    }
  }

  return (
    <MiseEnPageCompte
      titre="Ça arrive à tout le monde."
      sousTitre="Entrez votre adresse : nous vous envoyons un lien pour choisir un nouveau mot de passe."
    >
      <Seo titre="Mot de passe oublié" chemin="/mot-de-passe-oublie" prive />
      {message && <Alerte type="erreur">{message}</Alerte>}

      {envoye ? (
        <Alerte type="succes">
          Si un compte existe pour <strong>{email}</strong>, un lien vient d'être envoyé. Il est valable 60 minutes.
        </Alerte>
      ) : (
        <form onSubmit={envoyer} noValidate className="space-y-5">
          <Champ label="E-mail" name="email" type="email" autoComplete="email" placeholder="vous@exemple.ma"
            value={email} onChange={(e) => setEmail(e.target.value)} erreur={erreurs.email} required />
          <Bouton enCours={enCours}>Envoyer le lien</Bouton>
        </form>
      )}

      <Link to="/connexion" className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-menthe hover:underline">
        <ArrowLeft size={16} /> Retour à la connexion
      </Link>
    </MiseEnPageCompte>
  )
}

export default MotDePasseOublie
