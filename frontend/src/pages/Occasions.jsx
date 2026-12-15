import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import Seo from '../components/Seo'
import Photo from '../components/public/Photo'
import AppelFinal from '../components/public/AppelFinal'
import { occasions } from '../data/occasions'

/*
  Page « Idées d'occasions » : toutes les occasions en mosaïque de photos.
  La première occupe une grande case ; chaque carte mène à la page de l'occasion.
*/
function Occasions() {
  return (
    <>
      <Seo
        titre="Idées d'occasions"
        description="Ftour de Ramadan, couscous du vendredi, anniversaire, mariage, soirée henné, Aïd, plage : des idées et des listes de tâches pour organiser chaque lamma."
        chemin="/occasions"
      />

      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:pt-16">
        <h1 className="max-w-4xl font-titre text-5xl leading-[1] sm:text-7xl">Des idées pour chaque lamma.</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-encre/70">
          Pour chaque occasion : des conseils, une liste de tâches à reprendre et un message d'invitation à copier.
        </p>

        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {occasions.map((occasion, index) => (
            <li key={occasion.slug} className={index === 0 ? 'sm:col-span-2 lg:row-span-2' : ''}>
              <Link to={`/occasions/${occasion.slug}`} className="cadre-photo group relative block h-full min-h-80 overflow-hidden rounded-[2rem] bg-encre">
                <div className="absolute inset-0">
                  <Photo photo={occasion.photo} ratio={index === 0 ? [4, 3] : [4, 5]} tailles={index === 0 ? '(min-width: 1024px) 66vw, 100vw' : '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'} prioritaire={index < 3} />
                </div>
                {/* Un dégradé sombre en bas pour que le texte reste lisible sur la photo */}
                <div className="absolute inset-0 bg-gradient-to-t from-encre/90 via-encre/55 to-encre/5" />
                <div className="relative flex h-full min-h-80 flex-col justify-end p-6 text-creme">
                  <h2 className={`font-titre leading-tight ${index === 0 ? 'text-4xl sm:text-5xl' : 'text-3xl'}`}>{occasion.titre}</h2>
                  <p className="mt-2 max-w-md text-creme/85">{occasion.accroche}</p>
                  <span className="mt-4 flex items-center gap-1 text-sm font-medium text-orange">
                    Voir les idées <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <AppelFinal titre="Votre occasion n'est pas dans la liste ? Lamma s'adapte." />
    </>
  )
}

export default Occasions
