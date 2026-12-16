import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { SqueletteApplication } from './Squelettes'

// Affiche la page seulement si l'utilisateur est connecté, sinon renvoie vers /connexion
function RouteProtegee({ children }) {
  const { utilisateur, chargement } = useAuth()

  if (chargement) {
    return <SqueletteApplication /> // on attend la réponse de /moi : l'écran a déjà sa forme
  }
  if (!utilisateur) {
    return <Navigate to="/connexion" replace />
  }
  return children
}

export default RouteProtegee
