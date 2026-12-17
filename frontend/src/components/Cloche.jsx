import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Bell } from 'lucide-react'
import api from '../api/client'

/*
  NOT-01 : la cloche du menu, avec le nombre de notifications non lues.
  Le nombre est redemandé (réponse très légère) :
  - à chaque changement de page
  - toutes les minutes, tant que l'onglet du navigateur est visible
  - tout de suite quand la page Notifications marque des notifications comme lues
*/
function Cloche() {
  const [nonLues, setNonLues] = useState(0)
  const { pathname } = useLocation()

  useEffect(() => {
    function actualiser() {
      if (document.visibilityState === 'visible') {
        api.get('/notifications/non-lues').then((reponse) => setNonLues(reponse.data.non_lues)).catch(() => {})
      }
    }
    actualiser()
    const minuterie = setInterval(actualiser, 60000)
    window.addEventListener('notifications-lues', actualiser)
    return () => {
      clearInterval(minuterie)
      window.removeEventListener('notifications-lues', actualiser)
    }
  }, [pathname])

  const libelle = nonLues > 0 ? `Notifications, ${nonLues} non lue${nonLues > 1 ? 's' : ''}` : 'Notifications'

  return (
    <NavLink to="/notifications" aria-label={libelle}
      className={({ isActive }) => `relative grid size-10 place-items-center rounded-lg ${isActive ? 'bg-encre text-creme' : 'hover:bg-encre/5'}`}>
      <Bell size={19} aria-hidden="true" />
      {nonLues > 0 && (
        <span aria-hidden="true"
          className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-orange px-1 text-[0.7rem] font-semibold text-encre tabular-nums ring-2 ring-menthe-pale">
          {nonLues > 9 ? '9+' : nonLues}
        </span>
      )}
    </NavLink>
  )
}

export default Cloche
