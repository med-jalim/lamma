import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import RouteProtegee from './components/RouteProtegee'
import RoutePublique from './components/RoutePublique'
import Accueil from './pages/Accueil'
import Connexion from './pages/Connexion'
import Inscription from './pages/Inscription'
import MotDePasseOublie from './pages/MotDePasseOublie'
import ReinitialiserMotDePasse from './pages/ReinitialiserMotDePasse'

// Liste des pages de l'application et de leurs adresses
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Pages réservées aux utilisateurs connectés */}
          <Route path="/" element={<RouteProtegee><Accueil /></RouteProtegee>} />

          {/* Pages de compte (pour les visiteurs non connectés) */}
          <Route path="/connexion" element={<RoutePublique><Connexion /></RoutePublique>} />
          <Route path="/inscription" element={<RoutePublique><Inscription /></RoutePublique>} />
          <Route path="/mot-de-passe-oublie" element={<RoutePublique><MotDePasseOublie /></RoutePublique>} />
          <Route path="/reinitialiser-mot-de-passe" element={<ReinitialiserMotDePasse />} />

          {/* Adresse inconnue : retour à l'accueil */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
