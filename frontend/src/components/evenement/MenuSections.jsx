import { chiffreDe } from '../../utils/sectionsEvenement'

/*
  Ordinateur : le menu des sections, sous la fiche de l'événement, avec un chiffre à jour à droite.
  - sections : la liste renvoyée par sectionsVisibles()
  - ouverte : la clé de la section affichée
  - apercu : les chiffres (null pendant leur chargement)
*/
function MenuSections({ sections, ouverte, apercu, evenement, onOuvrir }) {
  return (
    <nav aria-label="Sections de l'événement" className="hidden space-y-0.5 border-t border-encre/10 p-2.5 lg:block">
      {sections.map(({ cle, libelle, Icone }) => {
        const active = cle === ouverte
        return (
          <button key={cle} type="button" onClick={() => onOuvrir(cle)} aria-current={active ? 'page' : undefined}
            className={`flex h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 text-left font-medium transition-colors
              ${active ? 'bg-encre text-creme' : 'hover:bg-encre/5'}`}>
            <Icone size={19} className={active ? 'text-orange' : 'text-menthe'} aria-hidden="true" />
            <span className="flex-1">{libelle}</span>
            <span className={`text-sm font-normal tabular-nums ${active ? 'text-creme/80' : 'text-encre/70'}`}>
              {apercu && chiffreDe(cle, apercu, evenement)?.court}
            </span>
          </button>
        )
      })}
    </nav>
  )
}

export default MenuSections
