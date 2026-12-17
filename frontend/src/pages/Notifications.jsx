import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BellOff, CheckCheck, Settings } from 'lucide-react'
import api from '../api/client'
import { messageGeneral } from '../api/erreurs'
import Alerte from '../components/Alerte'
import MiseEnPageApp from '../components/MiseEnPageApp'
import { SqueletteNotifications } from '../components/Squelettes'
import { iconeNotification, lienNotification, signalerNotificationsLues } from '../utils/notifications'
import { ilYa } from '../utils/dates'

/*
  NOT-01 : le centre de notifications, lues et non lues.
  Une notification non lue a un fond clair et un point orange. Un clic la marque comme lue
  et ouvre le bon onglet de l'événement (les échanges pour une mention, l'album pour un résumé...).
*/
function Notifications() {
  const [donnees, setDonnees] = useState(null) // { non_lues, notifications }
  const [erreur, setErreur] = useState(null)
  const [enCours, setEnCours] = useState(false)
  const naviguer = useNavigate()

  useEffect(() => {
    api.get('/notifications')
      .then((reponse) => setDonnees(reponse.data))
      .catch((e) => setErreur(messageGeneral(e)))
  }, [])

  async function ouvrir(notification) {
    if (!notification.lue) {
      // On n'attend pas le serveur pour changer de page : la notification est marquée lue en arrière-plan
      api.post(`/notifications/${notification.id}/lue`).then(signalerNotificationsLues).catch(() => {})
    }
    const lien = lienNotification(notification)
    if (lien) {
      naviguer(lien)
    } else {
      setDonnees((avant) => ({
        non_lues: Math.max(0, avant.non_lues - (notification.lue ? 0 : 1)),
        notifications: avant.notifications.map((n) => (n.id === notification.id ? { ...n, lue: true } : n)),
      }))
    }
  }

  async function toutLire() {
    setEnCours(true)
    try {
      await api.post('/notifications/tout-lire')
      setDonnees((avant) => ({ non_lues: 0, notifications: avant.notifications.map((n) => ({ ...n, lue: true })) }))
      signalerNotificationsLues()
    } catch (e) {
      setErreur(messageGeneral(e))
    }
    setEnCours(false)
  }

  return (
    <MiseEnPageApp>
      <div className="mx-auto max-w-2xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-titre text-4xl">Notifications</h1>
            {donnees && (
              <p className="mt-1 text-sm text-encre/60">
                {donnees.non_lues > 0 ? `${donnees.non_lues} non lue${donnees.non_lues > 1 ? 's' : ''}` : 'Vous êtes à jour.'}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {donnees?.non_lues > 0 && (
              <button type="button" onClick={toutLire} disabled={enCours}
                className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border-2 border-encre/10 bg-creme px-3 text-sm font-medium hover:border-encre/30 disabled:opacity-60">
                <CheckCheck size={16} aria-hidden="true" /> Tout marquer comme lu
              </button>
            )}
            <Link to="/profil#notifications" aria-label="Choisir mes notifications"
              className="grid size-10 place-items-center rounded-xl border-2 border-encre/10 bg-creme hover:border-encre/30">
              <Settings size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-6">
          {erreur && <Alerte type="erreur">{erreur}</Alerte>}
          {!donnees && !erreur && <SqueletteNotifications />}

          {donnees && donnees.notifications.length === 0 && (
            // État vide : une action, choisir ce que l'on veut recevoir
            <div className="rounded-3xl bg-creme p-8 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-menthe-pale text-menthe"><BellOff size={24} aria-hidden="true" /></span>
              <p className="mt-4 font-titre text-xl">Rien de nouveau pour l'instant</p>
              <p className="mx-auto mt-2 max-w-sm text-pretty text-sm text-encre/60">
                Les invitations, les réponses de vos invités et les messages qui vous citent apparaîtront ici.
              </p>
              <Link to="/profil#notifications" className="mt-5 inline-flex h-11 items-center rounded-xl bg-encre px-5 text-sm font-medium text-creme hover:bg-encre/90">
                Choisir mes notifications
              </Link>
            </div>
          )}

          {donnees && donnees.notifications.length > 0 && (
            <ul className="space-y-2">
              {donnees.notifications.map((notification) => {
                const Icone = iconeNotification(notification.type)
                return (
                  <li key={notification.id}>
                    <button type="button" onClick={() => ouvrir(notification)}
                      className={`flex w-full cursor-pointer items-start gap-3 rounded-2xl p-4 text-left transition hover:ring-2 hover:ring-encre/10
                        ${notification.lue ? 'bg-creme/50 text-encre/70' : 'bg-creme shadow-sm'}`}>
                      <span className={`grid size-10 shrink-0 place-items-center rounded-full ${notification.lue ? 'bg-encre/5 text-encre/50' : 'bg-orange/15 text-orange-fonce'}`}>
                        <Icone size={18} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-pretty text-sm ${notification.lue ? '' : 'font-medium'}`}>{notification.contenu}</span>
                        <time dateTime={notification.date} className="mt-0.5 block text-xs text-encre/50">{ilYa(notification.date)}</time>
                      </span>
                      {!notification.lue && (
                        <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-orange">
                          <span className="sr-only">Non lue</span>
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </MiseEnPageApp>
  )
}

export default Notifications
