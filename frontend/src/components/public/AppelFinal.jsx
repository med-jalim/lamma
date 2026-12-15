import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Photo from './Photo'
import { photos } from '../../utils/photos'

// Le dernier appel à s'inscrire, en bas des pages publiques, sur une photo de thé versé
function AppelFinal({ titre = 'La prochaine lamma commence ici.' }) {
  return (
    <section className="mx-auto mt-28 max-w-7xl px-4 sm:px-6">
      <div className="relative isolate overflow-hidden rounded-[2.5rem] bg-encre">
        <div className="absolute inset-0 -z-10 opacity-45">
          <Photo photo={photos.theVerse} ratio={[16, 7]} tailles="100vw" />
        </div>
        <div className="flex flex-col items-start justify-between gap-8 p-8 sm:p-14 lg:flex-row lg:items-end">
          <h2 className="max-w-2xl font-titre text-4xl leading-tight text-creme sm:text-6xl">{titre}</h2>
          <Link to="/inscription" className="flex h-14 shrink-0 items-center gap-2 rounded-2xl bg-orange px-6 text-lg font-medium text-encre transition-colors hover:bg-orange-fonce active:scale-[0.98]">
            Créer mon compte <ArrowRight size={20} />
          </Link>
        </div>
      </div>
    </section>
  )
}

export default AppelFinal
