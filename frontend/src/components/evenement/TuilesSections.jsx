import { ChevronRight, FileText } from 'lucide-react'
import { chiffreDe } from '../../utils/sectionsEvenement'

/*
  Téléphone et tablette : une tuile par section, avec son chiffre. Un toucher ouvre la section.
  Pour un organisateur, « Infos et équipe » est une simple ligne en bas : le nombre de personnes est déjà dans « Invités ».
*/
function TuilesSections({ sections, apercu, evenement, onOuvrir }) {
  const estOrganisateur = evenement.role !== 'invite'
  const tuiles = sections
    .filter(({ cle }) => cle !== 'apercu' && !(estOrganisateur && cle === 'details'))
    .map((section) => ({ ...section, chiffre: chiffreDe(section.cle, apercu, evenement) }))

  return (
    <nav aria-label="Sections de l'événement" className="space-y-3 lg:hidden">
      {/* Nombre impair de tuiles : la dernière prend les deux colonnes */}
      <div className="grid grid-cols-2 gap-3 [&>*:last-child:nth-child(odd)]:col-span-2">
        {tuiles.map(({ cle, libelle, Icone, chiffre }) => (
          <button key={cle} type="button" onClick={() => onOuvrir(cle)}
            className="cursor-pointer rounded-3xl bg-creme p-4 text-left transition active:scale-[0.98]">
            <span className="flex items-center gap-2 text-sm font-medium"><Icone size={18} className="text-menthe" aria-hidden="true" /> {libelle}</span>
            <span className="mt-3 block break-words font-titre text-2xl leading-tight tabular-nums">{chiffre?.nombre}</span>
            <span className="block text-sm text-encre/70">{chiffre?.legende}</span>
          </button>
        ))}
      </div>

      {estOrganisateur && (
        <button type="button" onClick={() => onOuvrir('details')}
          className="flex w-full cursor-pointer items-center gap-4 rounded-3xl bg-creme p-4 text-left transition active:scale-[0.98]">
          <FileText size={20} className="text-menthe" aria-hidden="true" />
          <span className="flex-1">
            <span className="block font-medium">Infos et équipe</span>
            <span className="block text-sm text-encre/70">Description, places, co-organisateurs</span>
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      )}
    </nav>
  )
}

export default TuilesSections
