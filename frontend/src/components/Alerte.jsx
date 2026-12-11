import { CircleAlert, CircleCheck, Info } from 'lucide-react'

// Les trois types de messages : succès (menthe), erreur (grenade), information (orange)
const styles = {
  succes: { classes: 'bg-menthe/10 text-menthe border-menthe/30', Icone: CircleCheck },
  erreur: { classes: 'bg-grenade/10 text-grenade border-grenade/30', Icone: CircleAlert },
  info: { classes: 'bg-orange/10 text-encre border-orange/40', Icone: Info },
}

/*
  Message affiché en haut d'un formulaire.
  role="alert" : les lecteurs d'écran annoncent le message dès qu'il apparaît.
*/
function Alerte({ type = 'info', children }) {
  const { classes, Icone } = styles[type]

  return (
    <div role="alert" className={`apparaitre mb-6 flex gap-3 rounded-xl border px-4 py-3 text-sm ${classes}`}>
      <Icone size={20} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  )
}

export default Alerte
