import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import RouteProtegee from './components/RouteProtegee'
import RoutePublique from './components/RoutePublique'
import ZoneCompte from './components/ZoneCompte'
import Connexion from './pages/Connexion'
import Inscription from './pages/Inscription'
import MotDePasseOublie from './pages/MotDePasseOublie'
import ReinitialiserMotDePasse from './pages/ReinitialiserMotDePasse'
import TableauDeBord from './pages/TableauDeBord'
import EvenementsListe from './pages/EvenementsListe'
import EvenementFormulaire from './pages/EvenementFormulaire'
import EvenementDetail from './pages/EvenementDetail'
import Profil from './pages/Profil'
import Notifications from './pages/Notifications'
import Administration from './pages/Administration'
import Groupes from './pages/Groupes'
import GroupeDetail from './pages/GroupeDetail'
import RejoindreGroupe from './pages/RejoindreGroupe'
import PagePublique from './pages/PagePublique'
import ReponseInvitation from './pages/ReponseInvitation'
import MiseEnPagePublique from './components/public/MiseEnPagePublique'
import Accueil from './pages/Accueil'
import Fonctionnalites from './pages/Fonctionnalites'
import CommentCaMarche from './pages/CommentCaMarche'
import Occasions from './pages/Occasions'
import Occasion from './pages/Occasion'
import APropos from './pages/APropos'
import Questions from './pages/Questions'
import Confidentialite from './pages/Confidentialite'
import PageIntrouvable from './pages/PageIntrouvable'

// Liste des pages de l'application et de leurs adresses
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Pages réservées aux utilisateurs connectés */}
          <Route path="/tableau-de-bord" element={<RouteProtegee><TableauDeBord /></RouteProtegee>} />
          <Route path="/evenements" element={<RouteProtegee><EvenementsListe /></RouteProtegee>} />
          <Route path="/evenements/nouveau" element={<RouteProtegee><EvenementFormulaire /></RouteProtegee>} />
          <Route path="/evenements/:id" element={<RouteProtegee><EvenementDetail /></RouteProtegee>} />
          <Route path="/evenements/:id/modifier" element={<RouteProtegee><EvenementFormulaire /></RouteProtegee>} />
          <Route path="/profil" element={<RouteProtegee><Profil /></RouteProtegee>} />
          <Route path="/notifications" element={<RouteProtegee><Notifications /></RouteProtegee>} />
          <Route path="/admin" element={<RouteProtegee><Administration /></RouteProtegee>} />
          <Route path="/groupes" element={<RouteProtegee><Groupes /></RouteProtegee>} />
          <Route path="/groupes/:id" element={<RouteProtegee><GroupeDetail /></RouteProtegee>} />
          <Route path="/groupes/rejoindre/:jeton" element={<RouteProtegee><RejoindreGroupe /></RouteProtegee>} />

          {/* Le site public : toutes ces pages partagent le menu et le bas de page de MiseEnPagePublique.
              Elles restent ouvertes à une personne connectée (le menu lui propose alors « Mes événements »). */}
          <Route element={<MiseEnPagePublique />}>
            <Route path="/" element={<Accueil />} />
            <Route path="/fonctionnalites" element={<Fonctionnalites />} />
            <Route path="/comment-ca-marche" element={<CommentCaMarche />} />
            <Route path="/occasions" element={<Occasions />} />
            <Route path="/occasions/:slug" element={<Occasion />} />
            <Route path="/a-propos" element={<APropos />} />
            <Route path="/questions" element={<Questions />} />
            <Route path="/confidentialite" element={<Confidentialite />} />

            {/* Adresse inconnue */}
            <Route path="*" element={<PageIntrouvable />} />
          </Route>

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
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
