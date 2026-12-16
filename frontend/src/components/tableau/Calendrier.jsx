import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'
import IconeCategorie from '../IconeCategorie'
import { cleJour, deplacer, joursAffiches, titrePeriode } from '../../utils/calendrier'

const nomsJours = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

// Couleur d'un événement : orange si je l'organise, menthe si je suis invité ; barré s'il est annulé
function classesEvenement(evenement) {
  const couleur = evenement.organise ? 'bg-orange/15 text-orange-fonce' : 'bg-menthe/15 text-menthe'
  return `${couleur} ${evenement.statut === 'annule' ? 'line-through opacity-60' : ''}`
}

function heure(evenement) {
  return new Date(evenement.date_debut).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

/*
  DSH-02 : calendrier de mes événements, par mois ou par semaine.
  - Vue mois : une grille ; on clique un jour pour voir ses événements en dessous.
  - Vue semaine : 7 colonnes avec l'heure et le titre de chaque événement.
  À chaque changement de période, on demande à l'API seulement les jours affichés.
*/
function Calendrier() {
  // « Aujourd'hui » est lu une seule fois, à l'ouverture (la fonction dans useState ne tourne qu'une fois)
  const [aujourdhui] = useState(() => cleJour(new Date()))
  const [mode, setMode] = useState('mois')                                // 'mois' ou 'semaine'
  const [reference, setReference] = useState(() => new Date())            // un jour de la période affichée
  const [jourChoisi, setJourChoisi] = useState(aujourdhui)
  const [evenements, setEvenements] = useState([])
  const [periodeChargee, setPeriodeChargee] = useState('')                // ex. « 2026-11-30/2027-01-03 »

  const jours = joursAffiches(reference, mode)
  const debut = cleJour(jours[0])
  const fin = cleJour(jours[jours.length - 1])
  // On charge tant que les événements affichés ne sont pas ceux de la période demandée
  const chargement = periodeChargee !== `${debut}/${fin}`

  // Les événements de la période ; on les recharge quand la période change
  useEffect(() => {
    api.get('/calendrier', { params: { debut, fin } }).then((reponse) => {
      setEvenements(reponse.data)
      setPeriodeChargee(`${debut}/${fin}`)
    })
  }, [debut, fin])

  // Les événements d'un jour donné
  function evenementsDu(jour) {
    return evenements.filter((evenement) => evenement.date_debut.startsWith(cleJour(jour)))
  }

  function revenirAujourdhui() {
    setReference(new Date(`${aujourdhui}T00:00`))
    setJourChoisi(aujourdhui)
  }

  const duJourChoisi = evenements.filter((evenement) => evenement.date_debut.startsWith(jourChoisi))
  const classeBoutonRond = 'grid size-10 cursor-pointer place-items-center rounded-xl hover:bg-encre/5'

  return (
    <section className="mt-12" aria-labelledby="titre-calendrier">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="titre-calendrier" className="font-titre text-3xl first-letter:uppercase">{titrePeriode(reference, mode)}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setReference((avant) => deplacer(avant, mode, -1))} className={classeBoutonRond}
            aria-label={mode === 'mois' ? 'Mois précédent' : 'Semaine précédente'}>
            <ChevronLeft size={20} />
          </button>
          <button type="button" onClick={revenirAujourdhui} className="h-10 cursor-pointer rounded-xl px-3 text-sm font-medium hover:bg-encre/5">
            Aujourd'hui
          </button>
          <button type="button" onClick={() => setReference((avant) => deplacer(avant, mode, 1))} className={classeBoutonRond}
            aria-label={mode === 'mois' ? 'Mois suivant' : 'Semaine suivante'}>
            <ChevronRight size={20} />
          </button>
          <div className="flex rounded-xl bg-encre/5 p-1" role="group" aria-label="Affichage">
            {[['mois', 'Mois'], ['semaine', 'Semaine']].map(([valeur, libelle]) => (
              <button key={valeur} type="button" onClick={() => setMode(valeur)} aria-pressed={mode === valeur}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-colors
                  ${mode === valeur ? 'bg-creme shadow-sm' : 'text-encre/60 hover:text-encre'}`}>
                {libelle}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Légende des couleurs */}
      <p className="mt-2 flex gap-4 text-sm text-encre/60">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-orange" /> J'organise</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-menthe" /> Je suis invité</span>
      </p>

      {/* Pendant le chargement, la grille reste à sa place et pulse doucement */}
      <div aria-busy={chargement} className={`mt-4 transition-opacity ${chargement ? 'opacity-60 motion-safe:animate-pulse' : ''}`}>
        {mode === 'mois' ? (
          <div className="overflow-hidden rounded-3xl bg-creme p-2 sm:p-3">
            <div className="grid grid-cols-7 text-center font-mono text-xs uppercase text-encre/50">
              {nomsJours.map((nom) => <p key={nom} className="py-2">{nom}</p>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {jours.map((jour) => {
                const cle = cleJour(jour)
                const liste = evenementsDu(jour)
                const horsMois = jour.getMonth() !== reference.getMonth()
                const choisi = cle === jourChoisi
                return (
                  <button key={cle} type="button" onClick={() => setJourChoisi(cle)} aria-pressed={choisi}
                    aria-label={`${jour.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}, ${liste.length} événement${liste.length > 1 ? 's' : ''}`}
                    className={`flex min-h-14 cursor-pointer flex-col items-stretch gap-1 rounded-xl p-1.5 text-left transition-colors sm:min-h-24
                      ${choisi ? 'bg-encre/10' : 'hover:bg-encre/5'} ${horsMois ? 'text-encre/30' : ''}`}>
                    <span className={`grid size-7 place-items-center self-center rounded-full text-sm tabular-nums sm:self-start
                      ${cle === aujourdhui ? 'bg-orange font-semibold text-encre' : ''}`}>
                      {jour.getDate()}
                    </span>
                    {/* Sur téléphone : des points ; sur grand écran : les titres (2 au plus) */}
                    <span className="flex justify-center gap-0.5 sm:hidden">
                      {liste.slice(0, 3).map((evenement) => (
                        <span key={evenement.id} className={`size-1.5 rounded-full ${evenement.organise ? 'bg-orange' : 'bg-menthe'}`} />
                      ))}
                    </span>
                    {liste.slice(0, 2).map((evenement) => (
                      <span key={evenement.id} className={`hidden truncate rounded-md px-1.5 py-0.5 text-xs font-medium sm:block ${classesEvenement(evenement)}`}>
                        {evenement.titre}
                      </span>
                    ))}
                    {liste.length > 2 && <span className="hidden px-1.5 text-xs text-encre/50 sm:block">+{liste.length - 2} autre{liste.length > 3 ? 's' : ''}</span>}
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="grid gap-2 md:grid-cols-7">
            {jours.map((jour) => {
              const cle = cleJour(jour)
              const liste = evenementsDu(jour)
              return (
                <div key={cle} className={`rounded-2xl p-3 md:min-h-48 ${cle === aujourdhui ? 'bg-orange/10' : 'bg-creme'}`}>
                  <p className="text-sm font-medium first-letter:uppercase">
                    {jour.toLocaleDateString('fr-FR', { weekday: 'short' })}{' '}
                    <span className="tabular-nums text-encre/60">{jour.getDate()}</span>
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {liste.map((evenement) => (
                      <li key={evenement.id}>
                        <Link to={`/evenements/${evenement.id}`} className={`block rounded-lg px-2 py-1.5 text-sm hover:brightness-95 ${classesEvenement(evenement)}`}>
                          <span className="block font-mono text-xs tabular-nums">{heure(evenement)}</span>
                          <span className="line-clamp-2 font-medium">{evenement.titre}</span>
                        </Link>
                      </li>
                    ))}
                    {liste.length === 0 && <li className="hidden text-sm text-encre/30 md:block">—</li>}
                  </ul>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Vue mois : les événements du jour choisi */}
      {mode === 'mois' && (
        <div className="mt-4 rounded-3xl bg-creme p-5">
          <p className="font-medium first-letter:uppercase">
            {new Date(`${jourChoisi}T00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          {duJourChoisi.length === 0 ? (
            <p className="mt-1 text-sm text-encre/60">Rien de prévu ce jour-là.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {duJourChoisi.map((evenement) => (
                <li key={evenement.id}>
                  <Link to={`/evenements/${evenement.id}`} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 hover:brightness-95 ${classesEvenement(evenement)}`}>
                    <IconeCategorie nom={evenement.icone} taille={18} />
                    <span className="font-mono text-sm tabular-nums">{heure(evenement)}</span>
                    <span className="truncate font-medium">{evenement.titre}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}

export default Calendrier
