import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Copy } from 'lucide-react'
import Seo from '../components/Seo'
import Photo from '../components/public/Photo'
import PageIntrouvable from './PageIntrouvable'
import { occasions, trouverOccasion } from '../data/occasions'
import { lancerConfettis } from '../utils/confettis'

/*
  La page d'une occasion (/occasions/:slug) : une grande photo, des conseils,
  une liste de tâches à cocher pour s'amuser (rien n'est enregistré) et un message d'invitation à copier.
*/
function Occasion() {
  const { slug } = useParams()
  const occasion = trouverOccasion(slug)
  const [cochees, setCochees] = useState([]) // les tâches cochées par le visiteur
  const [copie, setCopie] = useState(false)
  const carteTaches = useRef(null)
  const boutonCopier = useRef(null)

  // Adresse inconnue : la page « introuvable » habituelle
  if (!occasion) {
    return <PageIntrouvable />
  }

  // Coche ou décoche une tâche ; quand la dernière est cochée, on fête ça avec des confettis
  function basculer(tache) {
    const nouvelles = cochees.includes(tache) ? cochees.filter((t) => t !== tache) : [...cochees, tache]
    setCochees(nouvelles)
    if (nouvelles.length === occasion.taches.length) {
      lancerConfettis(carteTaches.current, 60)
    }
  }

  // Copie le message dans le presse-papiers, puis affiche « Message copié » pendant 2 secondes
  async function copierMessage() {
    try {
      await navigator.clipboard.writeText(occasion.message)
      setCopie(true)
      lancerConfettis(boutonCopier.current, 25)
      setTimeout(() => setCopie(false), 2000)
    } catch {
      // Navigateur qui refuse la copie : le message reste affiché, on peut le sélectionner à la main
    }
  }

  // Trois autres occasions à proposer en bas de page
  const autres = occasions.filter((o) => o.slug !== occasion.slug).slice(0, 3)

  return (
    <>
      <Seo titre={occasion.titreLong} description={occasion.description} chemin={`/occasions/${occasion.slug}`} />

      {/* La grande photo, avec le titre posé dessus */}
      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <div className="relative isolate overflow-hidden rounded-[2.5rem] bg-encre">
          <div className="absolute inset-0 -z-10">
            <Photo photo={occasion.photo} ratio={[16, 9]} tailles="100vw" prioritaire developpe />
          </div>
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-encre/90 via-encre/50 to-encre/20" />
          <div className="flex min-h-[28rem] flex-col justify-between p-6 text-creme sm:min-h-[34rem] sm:p-12">
            <Link to="/occasions" className="flex w-fit items-center gap-2 rounded-full bg-creme/15 px-4 py-2 text-sm font-medium backdrop-blur hover:bg-creme/25">
              <ArrowLeft size={16} /> Toutes les occasions
            </Link>
            <div>
              <h1 className="max-w-3xl font-titre text-5xl leading-[1] sm:text-7xl">{occasion.titre}</h1>
              <p className="mt-4 max-w-xl text-lg text-creme/85">{occasion.accroche}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-16 grid max-w-7xl gap-16 px-4 sm:px-6 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="max-w-2xl text-xl leading-relaxed">{occasion.intro}</p>

          {/* Les conseils */}
          <h2 className="mt-14 font-titre text-3xl sm:text-4xl">Nos conseils</h2>
          <ol className="mt-6 space-y-6">
            {occasion.conseils.map((conseil, index) => (
              <li key={conseil.titre} className="flex gap-5">
                <span className="font-titre text-4xl leading-none text-orange">{index + 1}</span>
                <div>
                  <h3 className="font-titre text-xl">{conseil.titre}</h3>
                  <p className="mt-1 leading-relaxed text-encre/70">{conseil.texte}</p>
                </div>
              </li>
            ))}
          </ol>

          {/* Le message d'invitation à copier */}
          <h2 className="mt-14 font-titre text-3xl sm:text-4xl">Le message d'invitation</h2>
          <figure className="mt-6 rounded-3xl rounded-bl-md bg-[#D9FDD3] p-6">
            <blockquote className="text-lg leading-relaxed">{occasion.message}</blockquote>
          </figure>
          <button ref={boutonCopier} type="button" onClick={copierMessage}
            className="mt-4 flex h-12 cursor-pointer items-center gap-2 rounded-xl bg-encre px-5 font-medium text-creme hover:bg-encre/90 active:scale-[0.98]">
            {copie ? <Check size={18} /> : <Copy size={18} />}
            {copie ? 'Message copié' : 'Copier le message'}
          </button>
          <p className="sr-only" aria-live="polite">{copie ? 'Message copié' : ''}</p>
        </div>

        {/* La liste de tâches, à cocher pour essayer */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div ref={carteTaches} className="rounded-[2rem] bg-creme p-6 sm:p-8">
            <h2 className="font-titre text-2xl">Idées de tâches</h2>
            <p className="mt-1 text-sm text-encre/60">
              Cochez pour essayer. {occasion.modele && <>Dans Lamma, le modèle « {occasion.modele} » en ajoute plusieurs d'un coup.</>}
            </p>
            <ul className="mt-5 space-y-2">
              {occasion.taches.map((tache) => {
                const faite = cochees.includes(tache)
                return (
                  <li key={tache}>
                    <button type="button" onClick={() => basculer(tache)} aria-pressed={faite}
                      className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-encre/5">
                      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition-colors ${faite ? 'border-menthe bg-menthe text-creme' : 'border-encre/25'}`}>
                        {faite && <Check size={15} strokeWidth={3} />}
                      </span>
                      <span className={faite ? 'text-encre/50 line-through' : ''}>{tache}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <p className="mt-4 font-mono text-xs text-encre/60">{cochees.length} sur {occasion.taches.length} prêtes</p>
            {cochees.length === occasion.taches.length && (
              <p className="apparaitre mt-2 font-titre text-xl text-menthe" role="status">Tout est prêt, bonne lamma !</p>
            )}
            <Link to="/inscription" className="mt-6 flex h-12 items-center justify-center gap-2 rounded-xl bg-orange font-medium text-encre transition-colors hover:bg-orange-fonce">
              Organiser avec Lamma <ArrowRight size={18} />
            </Link>
          </div>
        </aside>
      </section>

      {/* D'autres occasions */}
      <section className="mx-auto mt-28 max-w-7xl px-4 sm:px-6" aria-labelledby="titre-autres">
        <h2 id="titre-autres" className="font-titre text-3xl sm:text-4xl">D'autres idées</h2>
        <ul className="mt-8 grid gap-5 sm:grid-cols-3">
          {autres.map((autre) => (
            <li key={autre.slug}>
              <Link to={`/occasions/${autre.slug}`} className="cadre-photo group block">
                <div className="aspect-[4/3] overflow-hidden rounded-3xl">
                  <Photo photo={autre.photo} ratio={[4, 3]} tailles="(min-width: 640px) 33vw, 100vw" />
                </div>
                <p className="mt-3 font-titre text-xl group-hover:text-orange-fonce">{autre.titre}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

export default Occasion
