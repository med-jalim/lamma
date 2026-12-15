// Libellés et couleurs du module Tâches (les clés sont celles de la base de données)

export const statuts = {
  a_faire: { libelle: 'À faire', couleur: 'bg-encre/5 text-encre/70' },
  en_cours: { libelle: 'En cours', couleur: 'bg-orange/15 text-orange-fonce' },
  terminee: { libelle: 'Terminée', couleur: 'bg-menthe-pale text-menthe' },
  annulee: { libelle: 'Annulée', couleur: 'bg-grenade/10 text-grenade' },
}

export const priorites = {
  basse: { libelle: 'Priorité basse', couleur: 'bg-encre/5 text-encre/60' },
  normale: { libelle: 'Priorité normale', couleur: 'bg-encre/5 text-encre/60' },
  haute: { libelle: 'Priorité haute', couleur: 'bg-grenade text-creme' },
}

// Transforme { cle: { libelle } } en options pour la ListeDeroulante : [{ valeur, libelle }]
export function enOptions(objet) {
  return Object.entries(objet).map(([valeur, { libelle }]) => ({ valeur, libelle }))
}

// Une tâche est « finie » si elle est terminée ou annulée
export function estFinie(tache) {
  return tache.statut === 'terminee' || tache.statut === 'annulee'
}

// En retard : l'échéance est passée et la tâche n'est pas finie
export function estEnRetard(tache) {
  return tache.echeance !== null && !estFinie(tache) && new Date(tache.echeance) < new Date()
}
