import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../api/client'
import { erreursDesChamps, messageGeneral } from '../api/erreurs'
import MiseEnPageCompte from '../components/MiseEnPageCompte'
import ChampMotDePasse from '../components/ChampMotDePasse'
import ExigencesMotDePasse from '../components/ExigencesMotDePasse'
import Bouton from '../components/Bouton'
import Alerte from '../components/Alerte'
import Seo from '../components/Seo'

// AUT-04, étape 2 : la page ouverte par le lien de l'e-mail (?token=...&email=...)
function ReinitialiserMotDePasse() {
  const [parametres] = useSearchParams()
  const navigate = useNavigate()

  const [motDePasse, setMotDePasse] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [erreurs, setErreurs] = useState({})
  const [message, setMessage] = useState('')

  async function envoyer(evenement) {
    evenement.preventDefault()
    setEnCours(true)
    setErreurs({})
    setMessage('')

    try {
      await api.post('/mot-de-passe/reinitialiser', {
        token: parametres.get('token'),
        email: parametres.get('email'),
        password: motDePasse,
        password_confirmation: confirmation,
      })
      navigate('/connexion?reinitialise=1')
    } catch (erreur) {
      const erreursChamps = erreursDesChamps(erreur)
      setErreurs(erreursChamps)
      // Un jeton invalide ou expiré est renvoyé sur le champ « email » : on l'affiche en haut
      setMessage(erreursChamps.email ?? messageGeneral(erreur))
    } finally {
      setEnCours(false)
    }
  }

  return (
    <MiseEnPageCompte
      titre="On repart à neuf."
      sousTitre={`Choisissez un nouveau mot de passe pour ${parametres.get('email') ?? 'votre compte'}.`}
    >
      <Seo titre="Nouveau mot de passe" chemin="/reinitialiser-mot-de-passe" prive />
      {message && <Alerte type="erreur">{message}</Alerte>}

      <form onSubmit={envoyer} noValidate className="space-y-5">
        <div>
          <ChampMotDePasse label="Nouveau mot de passe" name="password" autoComplete="new-password"
            value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} erreur={erreurs.password} required />
          <ExigencesMotDePasse motDePasse={motDePasse} />
        </div>
        <ChampMotDePasse label="Confirmer le mot de passe" name="password_confirmation" autoComplete="new-password"
          value={confirmation} onChange={(e) => setConfirmation(e.target.value)} required />
        <Bouton enCours={enCours}>Enregistrer</Bouton>
      </form>
    </MiseEnPageCompte>
  )
}

export default ReinitialiserMotDePasse
