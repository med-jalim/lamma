import { LoaderCircle } from 'lucide-react'

/*
  Bouton principal orange.
  Pendant l'envoi (enCours = true) il est désactivé et affiche un petit cercle qui tourne.
*/
function Bouton({ enCours = false, children, ...autres }) {
  return (
    <button
      type="submit"
      disabled={enCours}
      className="group flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-orange px-6 font-medium text-encre
        transition duration-200 hover:bg-orange-fonce active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
      {...autres}
    >
      {enCours && <LoaderCircle size={20} className="animate-spin" />}
      {children}
    </button>
  )
}

export default Bouton
