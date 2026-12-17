import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Connexion, inscription : inutiles si l'utilisateur est déjà connecté.
// On l'envoie vers la page qu'il voulait ouvrir (« retour », donné par RouteProtegee), sinon le tableau de bord.
function RoutePublique({ children }) {
  const { utilisateur, chargement } = useAuth()
  const location = useLocation()

  if (chargement) {
    return null
  }
  if (utilisateur) {
    return <Navigate to={location.state?.retour ?? '/tableau-de-bord'} replace />
  }
  return children
}

export default RoutePublique
