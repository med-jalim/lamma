import { Link } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import BadgeStatut from './BadgeStatut'
import { jourEtMois } from '../utils/dates'
import IconeCategorie from './IconeCategorie'

// Une carte de la liste « Mes événements » : bloc date à gauche, informations à droite
function CarteEvenement({ evenement }) {
  const date = jourEtMois(evenement.date_debut)

  return (
    <Link
      to={`/evenements/${evenement.id}`}
      className="group flex min-w-0 gap-5 rounded-3xl bg-creme p-5 transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-encre/5"
    >
      {/* Bloc date : grand jour + mois, ou « ? » si la date n'est pas encore choisie */}
      <div className="grid h-20 w-16 shrink-0 place-items-center rounded-2xl bg-encre text-creme">
        {date ? (
          <div className="text-center">
            <p className="font-titre text-3xl leading-none">{date.jour}</p>
            <p className="mt-1 font-mono text-xs uppercase text-orange">{date.mois}</p>
          </div>
        ) : (
          <p className="font-titre text-3xl text-orange">?</p>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-menthe">
            <IconeCategorie nom={evenement.categorie.icone} taille={14} /> {evenement.categorie.libelle}
          </p>
          <BadgeStatut statut={evenement.statut} />
        </div>
        <h2 className="mt-2 truncate font-titre text-2xl group-hover:text-orange-fonce">{evenement.titre}</h2>
        <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-encre/60">
          <MapPin size={14} className="shrink-0" /> {evenement.lieu_nom ?? 'Lieu à définir'}
        </p>
      </div>
    </Link>
  )
}

export default CarteEvenement
