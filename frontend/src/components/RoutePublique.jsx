import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Accueil, connexion, inscription : inutiles si l'utilisateur est déjà connecté, on l'envoie vers ses événements
function RoutePublique({ children }) {
  const { utilisateur, chargement } = useAuth()

  if (chargement) {
    return null
  }
  if (utilisateur) {
    return <Navigate to="/tableau-de-bord" replace />
  }
  return children
}

export default RoutePublique
