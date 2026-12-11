import { createContext, useContext, useEffect, useState } from 'react'
import api from '../api/client'

/*
  Contexte d'authentification : il garde l'utilisateur connecté
  et le rend disponible dans toutes les pages avec useAuth().
*/
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [utilisateur, setUtilisateur] = useState(null)
  // Vrai pendant qu'on vérifie le jeton au démarrage (seulement s'il y a un jeton enregistré)
  const [chargement, setChargement] = useState(Boolean(localStorage.getItem('token')))

  // Au chargement de l'application : si un jeton est enregistré, on demande qui est connecté
  useEffect(() => {
    if (!localStorage.getItem('token')) {
      return
    }
    api.get('/moi')
      .then((reponse) => setUtilisateur(reponse.data))
      .catch(() => localStorage.removeItem('token')) // jeton expiré ou supprimé
      .finally(() => setChargement(false))
  }, [])

  // Connexion : on garde le jeton, puis l'utilisateur
  async function connexion(email, password, seSouvenir) {
    const reponse = await api.post('/connexion', { email, password, se_souvenir: seSouvenir })
    localStorage.setItem('token', reponse.data.token)
    setUtilisateur(reponse.data.utilisateur)
  }

  // Déconnexion : le serveur supprime le jeton, puis on l'oublie ici aussi
  async function deconnexion() {
    try {
      await api.post('/deconnexion')
    } finally {
      localStorage.removeItem('token')
      setUtilisateur(null)
    }
  }

  return (
    <AuthContext.Provider value={{ utilisateur, chargement, connexion, deconnexion }}>
      {children}
    </AuthContext.Provider>
  )
}

// Raccourci utilisé dans les pages : const { utilisateur } = useAuth()
export function useAuth() {
  return useContext(AuthContext)
}
