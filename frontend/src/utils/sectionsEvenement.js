import { FileText, Images, LayoutDashboard, ListChecks, MessageCircle, Users, Vote, Wallet } from 'lucide-react'
import { argent } from './argent'
import { accord, pluriel } from './pluriel'

// Un événement publié ou en cours : on peut encore inviter, répondre et voter
export function estActif(evenement) {
  return ['publie', 'en_cours'].includes(evenement.statut)
}

export function estModifiable(evenement) {
  return evenement.statut === 'brouillon' || estActif(evenement)
}

/*
  Les sections de la page d'un événement, dans l'ordre du menu. Chacun ne voit que celles auxquelles il a droit
  (le serveur vérifie les mêmes règles). « cle » est ce qu'on lit dans l'adresse : ?onglet=taches
*/
export function sectionsVisibles(evenement) {
  const estOrganisateur = evenement.role !== 'invite'
  const publie = evenement.statut !== 'brouillon'
  // EVT-02 : un membre du groupe qui n'a pas encore répondu ne voit ni les échanges ni l'album
  const participe = estOrganisateur || Boolean(evenement.mon_invitation)
  // Règle C3 : le budget est partagé entre les organisateurs et les invités qui viennent
  const partageLeBudget = estOrganisateur || evenement.mon_invitation?.statut === 'confirmee'

  return [
    { cle: 'apercu', libelle: 'Aperçu', Icone: LayoutDashboard },
    estOrganisateur && { cle: 'invites', libelle: 'Invités', Icone: Users },
    { cle: 'taches', libelle: 'Tâches', Icone: ListChecks },
    publie && { cle: 'sondages', libelle: 'Sondages', Icone: Vote },
    publie && partageLeBudget && { cle: 'budget', libelle: 'Budget', Icone: Wallet },
    publie && participe && { cle: 'echanges', libelle: 'Échanges', Icone: MessageCircle },
    publie && participe && { cle: 'album', libelle: 'Album', Icone: Images },
    { cle: 'details', libelle: estOrganisateur ? 'Infos et équipe' : 'Infos', Icone: FileText },
  ].filter(Boolean)
}

/*
  Le chiffre affiché à côté d'une section :
  - nombre et legende : pour les tuiles du téléphone (« 12 » puis « viennent, sur 22 »)
  - court : pour le menu de l'ordinateur (« 12 viennent »)
  apercu : la réponse de GET /evenements/{id}/apercu. Une section sans chiffre renvoie null.
*/
export function chiffreDe(cle, apercu, evenement) {
  const estOrganisateur = evenement.role !== 'invite'

  if (cle === 'invites' && apercu.invites) {
    const { total, compteurs } = apercu.invites
    const viennent = accord(compteurs.confirmee, 'vient', 'viennent')
    return {
      nombre: compteurs.confirmee,
      legende: total > 0 ? `${viennent}, sur ${total}` : 'invité pour l\'instant',
      court: total > 0 ? `${compteurs.confirmee} ${viennent}` : '',
    }
  }
  if (cle === 'taches') {
    const { total, terminees } = apercu.taches
    if (total === 0) {
      return { nombre: 0, legende: 'tâche pour l\'instant', court: '' }
    }
    return { nombre: `${terminees} sur ${total}`, legende: accord(terminees, 'terminée', 'terminées'), court: `${terminees} sur ${total}` }
  }
  if (cle === 'sondages' && apercu.sondages) {
    const { ouverts } = apercu.sondages
    return { nombre: ouverts, legende: 'en cours', court: ouverts > 0 ? `${ouverts} en cours` : '' }
  }
  if (cle === 'budget' && apercu.budget) {
    const { devise, total, ma_part: maPart } = apercu.budget
    const montant = argent(estOrganisateur ? total : maPart, devise)
    return { nombre: montant, legende: estOrganisateur ? 'dépensés' : 'votre part', court: montant }
  }
  if (cle === 'echanges' && apercu.echanges) {
    const { total } = apercu.echanges
    return { nombre: total, legende: accord(total, 'message', 'messages'), court: pluriel(total, 'message', 'messages') }
  }
  if (cle === 'album' && apercu.album) {
    const { total } = apercu.album // photos et vidéos
    return { nombre: total, legende: accord(total, 'souvenir', 'souvenirs'), court: pluriel(total, 'souvenir', 'souvenirs') }
  }
  if (cle === 'details') {
    const places = evenement.places_occupees
    return { nombre: places, legende: accord(places, 'personne vient', 'personnes viennent'), court: '' }
  }
  return null
}
