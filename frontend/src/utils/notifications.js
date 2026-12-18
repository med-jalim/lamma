import { Bell, CalendarClock, CalendarX2, ClipboardCheck, Images, Mail, MessageCircle, PartyPopper, UserCheck, Vote } from 'lucide-react'

/*
  NOT-01 : ce qu'affiche chaque type de notification (son icône) et où mène un clic dessus.
  Le type vient de l'API (table types_notification, colonne code).
*/
const ICONES = {
  invitation: Mail,
  modification: CalendarClock,
  annulation: CalendarX2,
  place_liberee: PartyPopper,
  relance: Bell,
  rappel_veille: CalendarClock,
  rappel_tache: ClipboardCheck,
  mention: MessageCircle,
  resume: Images,
  reponse: UserCheck,
  sondage: Vote,
}

// La section de l'événement à ouvrir selon le type (les autres types ouvrent la page de l'événement)
const ONGLETS = {
  mention: 'echanges',
  resume: 'album',
  rappel_tache: 'taches',
  reponse: 'invites',
  sondage: 'sondages',
}

export function iconeNotification(type) {
  return ICONES[type] ?? Bell
}

// « /evenements/5?onglet=echanges », ou null si la notification ne concerne pas un événement
export function lienNotification(notification) {
  if (!notification.evenement_id) {
    return null
  }
  const onglet = ONGLETS[notification.type]
  return `/evenements/${notification.evenement_id}${onglet ? `?onglet=${onglet}` : ''}`
}

// La cloche du menu écoute cet événement pour remettre son compteur à jour tout de suite
export function signalerNotificationsLues() {
  window.dispatchEvent(new Event('notifications-lues'))
}
