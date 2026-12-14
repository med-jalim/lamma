import { LoaderCircle } from 'lucide-react'

// Les trois styles de bouton de Lamma
const variantes = {
  principal: 'bg-orange text-encre hover:bg-orange-fonce',
  secondaire: 'border-2 border-encre/10 bg-creme text-encre hover:border-encre/30',
  danger: 'bg-grenade text-creme hover:bg-grenade/90',
}

/*
  Bouton de Lamma.
  - variante : principal (orange), secondaire (clair) ou danger (rouge)
  - enCours : pendant l'envoi, le bouton est désactivé et affiche un cercle qui tourne
  - pleineLargeur : prend toute la largeur (formulaires)
*/
function Bouton({ variante = 'principal', enCours = false, pleineLargeur = true, type = 'submit', children, ...autres }) {
  return (
    <button
      type={type}
      disabled={enCours}
      className={`flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 font-medium
        transition duration-200 active:scale-[0.98] disabled:cursor-wait disabled:opacity-70
        ${variantes[variante]} ${pleineLargeur ? 'w-full' : 'w-fit'}`}
      {...autres}
    >
      {enCours && <LoaderCircle size={20} className="animate-spin" />}
      {children}
    </button>
  )
}

export default Bouton
