import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Pages de connexion et d'inscription : inutiles si l'utilisateur est déjà connecté
function RoutePublique({ children }) {
  const { utilisateur, chargement } = useAuth()

  if (chargement) {
    return null
  }
  if (utilisateur) {
    return <Navigate to="/" replace />
  }
  return children
}

export default RoutePublique
