import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import api from '../api/client'
import { erreursDesChamps, messageGeneral } from '../api/erreurs'
import MiseEnPageCompte from '../components/MiseEnPageCompte'
import Champ from '../components/Champ'
import ChampMotDePasse from '../components/ChampMotDePasse'
import ExigencesMotDePasse from '../components/ExigencesMotDePasse'
import Bouton from '../components/Bouton'
import Alerte from '../components/Alerte'
import BoutonRenvoyerLien from '../components/BoutonRenvoyerLien'
import Seo from '../components/Seo'

// Valeurs vides du formulaire (les noms correspondent aux champs attendus par l'API)
const formulaireVide = { prenom: '', nom: '', email: '', password: '', password_confirmation: '' }

// AUT-01 : page d'inscription
function Inscription() {
  // L'e-mail peut arriver déjà rempli depuis une invitation (/inscription?email=...)
  const [parametres] = useSearchParams()
  const [formulaire, setFormulaire] = useState({ ...formulaireVide, email: parametres.get('email') ?? '' })
  const [enCours, setEnCours] = useState(false)
  const [erreurs, setErreurs] = useState({})
  const [message, setMessage] = useState('')
  const [compteCree, setCompteCree] = useState(false)
  const [refus, setRefus] = useState(0) // nombre d'envois refusés

  // Après chaque envoi refusé (donc une fois les messages d'erreur affichés),
  // le curseur va dans le premier champ à corriger
  useEffect(() => {
    if (refus > 0) {
      document.querySelector('[aria-invalid="true"]')?.focus()
    }
  }, [refus])

  // Une seule fonction pour tous les champs : elle utilise l'attribut name du champ modifié.
  // L'erreur du champ disparaît dès que la personne le corrige.
  function modifier(evenement) {
    const { name, value } = evenement.target
    setFormulaire({ ...formulaire, [name]: value })
    setErreurs({ ...erreurs, [name]: undefined })
  }

  function allerALaPremiereErreur() {
    setRefus((nombre) => nombre + 1)
  }

  async function envoyer(evenement) {
    evenement.preventDefault()

    // Vérifié tout de suite, sans attendre le serveur
    if (formulaire.password_confirmation !== formulaire.password) {
      setErreurs({ password_confirmation: 'Les deux mots de passe ne sont pas identiques.' })
      allerALaPremiereErreur()
      return
    }

    setEnCours(true)
    setErreurs({})
    setMessage('')

    try {
      await api.post('/inscription', formulaire)
      setCompteCree(true)
    } catch (erreur) {
      setErreurs(erreursDesChamps(erreur))
      setMessage(messageGeneral(erreur))
      allerALaPremiereErreur()
    } finally {
      setEnCours(false)
    }
  }

  // Après l'inscription : on demande d'ouvrir l'e-mail de vérification
  if (compteCree) {
    return (
      <MiseEnPageCompte titre="Ouvrez votre boîte mail.">
        <div className="rounded-2xl bg-creme p-6">
          <MailCheck size={40} className="text-menthe" />
          <p className="mt-4">
            Nous avons envoyé un lien à <strong>{formulaire.email}</strong>.
            Cliquez dessus pour activer votre compte. Le lien est valable 24 heures.
          </p>
          <p className="mt-4 text-sm text-encre/70">
            Rien reçu ? Regardez dans les spams, ou <BoutonRenvoyerLien email={formulaire.email} />
          </p>
        </div>
        <Link to="/connexion" className="mt-6 inline-block font-medium text-menthe underline-offset-4 hover:underline">
          Aller à la connexion
        </Link>
      </MiseEnPageCompte>
    )
  }

  return (
    <MiseEnPageCompte
      titre="Rassemblez votre monde."
      sousTitre="Un compte gratuit pour organiser vos fêtes, repas et sorties entre proches."
    >
      <Seo titre="Créer un compte" description="Créez votre compte Lamma gratuitement et organisez votre prochain repas de famille, anniversaire ou sortie entre amis." chemin="/inscription" />
      {message && <Alerte type="erreur">{message}</Alerte>}

      <form onSubmit={envoyer} noValidate className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Champ label="Prénom" name="prenom" autoComplete="given-name"
            value={formulaire.prenom} onChange={modifier} erreur={erreurs.prenom} required />
          <Champ label="Nom" name="nom" autoComplete="family-name"
            value={formulaire.nom} onChange={modifier} erreur={erreurs.nom} required />
        </div>

        <Champ label="E-mail" name="email" type="email" autoComplete="email" placeholder="vous@exemple.ma"
          value={formulaire.email} onChange={modifier} erreur={erreurs.email} required />

        <div>
          <ChampMotDePasse label="Mot de passe" name="password" autoComplete="new-password"
            value={formulaire.password} onChange={modifier} erreur={erreurs.password} required />
          <ExigencesMotDePasse motDePasse={formulaire.password} />
        </div>

        <ChampMotDePasse label="Confirmer le mot de passe" name="password_confirmation" autoComplete="new-password"
          value={formulaire.password_confirmation} onChange={modifier} erreur={erreurs.password_confirmation} required />

        <Bouton enCours={enCours}>Créer mon compte</Bouton>
      </form>

      <p className="mt-8 text-center text-sm text-encre/70">
        Déjà un compte ?{' '}
        <Link to="/connexion" className="font-medium text-encre underline decoration-orange decoration-2 underline-offset-4">
          Se connecter
        </Link>
      </p>
    </MiseEnPageCompte>
  )
}

export default Inscription
