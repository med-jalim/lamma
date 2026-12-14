import { statuts } from '../utils/evenements'

// Petite étiquette colorée qui affiche le statut d'un événement
function BadgeStatut({ statut }) {
  const { libelle, classes } = statuts[statut]

  return (
    <span className={`inline-flex rounded-full px-3 py-1 font-mono text-xs uppercase tracking-wider ${classes}`}>
      {libelle}
    </span>
  )
}

export default BadgeStatut
