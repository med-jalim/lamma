import { Link } from 'react-router-dom'
import Logo from './Logo'
import SceneTable from './SceneTable'

/*
  Mise en page commune aux pages de compte :
  la scène à gauche (grand écran seulement) et le formulaire à droite.
  - etape : petite étiquette, par exemple « 01 — Connexion »
  - titre et sousTitre : en-tête du formulaire
*/
function MiseEnPageCompte({ etape, titre, sousTitre, children }) {
  return (
    <div className="min-h-screen p-3 lg:grid lg:grid-cols-[1.1fr_1fr] lg:gap-3">
      <aside className="hidden lg:block lg:h-[calc(100vh-1.5rem)] lg:sticky lg:top-3">
        <SceneTable />
      </aside>

      <main className="flex min-h-[calc(100vh-1.5rem)] flex-col px-4 py-6 sm:px-10 lg:px-16">
        <Link to="/" className="w-fit" aria-label="Lamma, accueil">
          <Logo forme="horizontal" className="h-8" />
        </Link>

        <div className="apparaitre my-auto w-full max-w-md py-10">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-menthe">{etape}</p>
          <h1 className="mt-3 font-titre text-4xl leading-tight sm:text-5xl">{titre}</h1>
          {sousTitre && <p className="mt-3 text-encre/70">{sousTitre}</p>}

          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  )
}

export default MiseEnPageCompte
