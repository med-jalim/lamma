import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Seo from '../components/Seo'
import EnTetePublic from '../components/public/EnTetePublic'

// Une adresse qui n'existe pas : on le dit clairement (et Google ne l'indexe pas)
function PageIntrouvable() {
  return (
    <div className="min-h-screen">
      <Seo titre="Page introuvable" prive />
      <EnTetePublic />
      <main className="mx-auto max-w-3xl px-4 pt-16 text-center sm:px-6">
        <p lang="ar" dir="rtl" className="font-titre text-8xl text-orange">لمة؟</p>
        <h1 className="mt-6 font-titre text-4xl sm:text-5xl">Tout le monde est là… sauf cette page.</h1>
        <p className="mt-4 text-lg text-encre/70">L'adresse a peut-être changé, ou le lien est incomplet.</p>
        <Link to="/" className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-encre px-5 font-medium text-creme hover:bg-encre/90">
          <ArrowLeft size={18} /> Retour à l'accueil
        </Link>
      </main>
    </div>
  )
}

export default PageIntrouvable
