import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { SqueletteApplication } from './Squelettes'

// Affiche la page seulement si l'utilisateur est connecté, sinon renvoie vers /connexion.
// La page demandée est gardée dans « retour » : après la connexion, on y revient.
function RouteProtegee({ children }) {
  const { utilisateur, chargement } = useAuth()
  const location = useLocation()

  if (chargement) {
    return <SqueletteApplication /> // on attend la réponse de /moi : l'écran a déjà sa forme
  }
  if (!utilisateur) {
    return <Navigate to="/connexion" replace state={{ retour: location.pathname }} />
  }
  return children
}

export default RouteProtegee
