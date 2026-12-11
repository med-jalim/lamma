/*
  Scène « La Table » (partie gauche des pages de compte).
  1. Le symbole de LAMMA se dessine : les trois têtes tombent, puis le trait se trace.
  2. Des tickets de réponse flottent autour, comme des invités qui répondent en direct.
  Les animations sont écrites en CSS dans index.css (classes tete, trait, ticket).
*/

// Exemples de réponses affichées sur les tickets (couleur = statut)
const tickets = [
  { initiale: 'S', nom: 'Sara', statut: 'Confirmée · +2', couleur: 'bg-menthe', position: 'top-[14%] left-[8%]', rotation: '-6deg', delai: '1.4s' },
  { initiale: 'Y', nom: 'Youssef', statut: 'Peut-être', couleur: 'bg-orange', position: 'top-[30%] right-[6%]', rotation: '5deg', delai: '1.8s' },
  { initiale: 'N', nom: 'Nadia', statut: 'Confirmée', couleur: 'bg-menthe', position: 'bottom-[24%] left-[14%]', rotation: '3deg', delai: '2.2s' },
]

function SceneTable() {
  return (
    <div className="relative h-full overflow-hidden rounded-[2rem] bg-encre text-creme">
      {/* Lumière orange douce derrière le symbole */}
      <div className="absolute left-1/2 top-1/2 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange/25 blur-3xl" />

      {/* Le symbole qui se dessine */}
      <svg viewBox="70 170 200 160" className="absolute left-1/2 top-1/2 w-[46%] -translate-x-1/2 -translate-y-[60%]" aria-hidden="true">
        <g fill="#F07A1E">
          <circle className="tete" cx="99.3" cy="203.2" r="19" style={{ animationDelay: '0.1s' }} />
          <circle className="tete" cx="170.1" cy="219.5" r="19" style={{ animationDelay: '0.25s' }} />
          <circle className="tete" cx="240.8" cy="203.2" r="19" style={{ animationDelay: '0.4s' }} />
        </g>
        <path
          className="trait"
          pathLength="1"
          d="M99.3 244 C99.3 320.2 170.1 320.2 170.1 260.3 C170.1 320.2 240.8 320.2 240.8 244"
          fill="none" stroke="#F07A1E" strokeWidth="24.5" strokeLinecap="round"
        />
      </svg>

      {/* Les tickets de réponse */}
      {tickets.map((ticket) => (
        <div
          key={ticket.nom}
          className={`ticket absolute ${ticket.position} hidden items-center gap-3 rounded-2xl bg-creme px-4 py-3 text-encre shadow-xl xl:flex`}
          style={{ '--rotation': ticket.rotation, animationDelay: `${ticket.delai}, ${ticket.delai}` }}
          aria-hidden="true"
        >
          <span className={`grid h-9 w-9 place-items-center rounded-full ${ticket.couleur} font-titre text-creme`}>
            {ticket.initiale}
          </span>
          <span>
            <span className="block text-sm font-medium">{ticket.nom}</span>
            <span className="block font-mono text-xs text-encre/60">{ticket.statut}</span>
          </span>
        </div>
      ))}

      {/* Phrase d'accroche en bas */}
      <div className="absolute inset-x-10 bottom-10">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-creme/50">
          Lamma · <span lang="ar" className="font-texte text-sm tracking-normal">لمّة</span>
        </p>
        <p className="mt-2 font-titre text-4xl leading-tight 2xl:text-5xl">
          On se retrouve <span className="text-orange">quand ?</span>
        </p>
      </div>
    </div>
  )
}

export default SceneTable
