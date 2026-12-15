import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import RouteProtegee from './components/RouteProtegee'
import RoutePublique from './components/RoutePublique'
import ZoneCompte from './components/ZoneCompte'
import Connexion from './pages/Connexion'
import Inscription from './pages/Inscription'
import MotDePasseOublie from './pages/MotDePasseOublie'
import ReinitialiserMotDePasse from './pages/ReinitialiserMotDePasse'
import EvenementsListe from './pages/EvenementsListe'
import EvenementFormulaire from './pages/EvenementFormulaire'
import EvenementDetail from './pages/EvenementDetail'
import PagePublique from './pages/PagePublique'
import ReponseInvitation from './pages/ReponseInvitation'
import Accueil from './pages/Accueil'
import Confidentialite from './pages/Confidentialite'
import PageIntrouvable from './pages/PageIntrouvable'

// Liste des pages de l'application et de leurs adresses
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Pages réservées aux utilisateurs connectés */}
          <Route path="/evenements" element={<RouteProtegee><EvenementsListe /></RouteProtegee>} />
          <Route path="/evenements/nouveau" element={<RouteProtegee><EvenementFormulaire /></RouteProtegee>} />
          <Route path="/evenements/:id" element={<RouteProtegee><EvenementDetail /></RouteProtegee>} />
          <Route path="/evenements/:id/modifier" element={<RouteProtegee><EvenementFormulaire /></RouteProtegee>} />

          {/* Pages publiques : l'accueil (une personne connectée va vers ses événements) et la confidentialité */}
          <Route path="/" element={<RoutePublique><Accueil /></RoutePublique>} />
          <Route path="/confidentialite" element={<Confidentialite />} />

          {/* Page publique d'un événement (EVT-08), sans compte */}
          <Route path="/e/:jeton" element={<PagePublique />} />

          {/* Réponse à une invitation (INV-03), sans compte : le lien personnel de l'e-mail */}
          <Route path="/invitation/:jeton" element={<ReponseInvitation />} />

          {/* Pages de compte (pour les visiteurs non connectés).
              Elles partagent le même cadre ZoneCompte, qui reste affiché d'une page à l'autre. */}
          <Route element={<ZoneCompte />}>
            <Route path="/connexion" element={<RoutePublique><Connexion /></RoutePublique>} />
            <Route path="/inscription" element={<RoutePublique><Inscription /></RoutePublique>} />
            <Route path="/mot-de-passe-oublie" element={<RoutePublique><MotDePasseOublie /></RoutePublique>} />
            <Route path="/reinitialiser-mot-de-passe" element={<ReinitialiserMotDePasse />} />
          </Route>

          {/* Adresse inconnue : retour à l'accueil */}
          <Route path="*" element={<PageIntrouvable />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
