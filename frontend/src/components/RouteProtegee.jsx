import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Affiche la page seulement si l'utilisateur est connecté, sinon renvoie vers /connexion
function RouteProtegee({ children }) {
  const { utilisateur, chargement } = useAuth()

  if (chargement) {
    return null // on attend la réponse de /moi avant de décider
  }
  if (!utilisateur) {
    return <Navigate to="/connexion" replace />
  }
  return children
}

export default RouteProtegee
