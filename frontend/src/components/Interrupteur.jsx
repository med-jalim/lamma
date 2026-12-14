/*
  Interrupteur oui / non (remplace la case à cocher).
  - actif : true ou false
  - onChange(nouvelleValeur)
  - titre et texte : ce que l'interrupteur active
*/
function Interrupteur({ actif, onChange, titre, texte }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={actif}
      onClick={() => onChange(!actif)}
      className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl border-2 border-encre/10 p-4 text-left transition hover:border-encre/25"
    >
      <span>
        <span className="block font-medium">{titre}</span>
        {texte && <span className="block text-sm text-encre/60">{texte}</span>}
      </span>

      {/* Le rail et la pastille qui glisse */}
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${actif ? 'bg-menthe' : 'bg-encre/15'}`}>
        <span className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-creme shadow transition-transform duration-200 ${actif ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  )
}

export default Interrupteur
