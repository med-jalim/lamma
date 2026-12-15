// Libellés et couleurs des réponses d'invitation (les clés sont celles de la base de données)
export const reponses = {
  confirmee: { libelle: 'Vient', couleur: 'bg-menthe text-creme' },
  peut_etre: { libelle: 'Peut-être', couleur: 'bg-orange/15 text-orange-fonce' },
  declinee: { libelle: 'Ne vient pas', couleur: 'bg-encre/10 text-encre/60' },
  sans_reponse: { libelle: 'Sans réponse', couleur: 'border border-encre/15 text-encre/60' },
  liste_attente: { libelle: 'Liste d\'attente', couleur: 'bg-grenade/10 text-grenade' },
}

/*
  Trouve toutes les adresses e-mail dans un texte (saisie libre ou fichier CSV, INV-01).
  Peu importe le séparateur : virgule, point-virgule, espace, retour à la ligne...
  Renvoie une liste sans doublons, en minuscules.
*/
export function extraireEmails(texte) {
  const trouvees = texte.match(/[^\s,;<>"']+@[^\s,;<>"']+\.[a-z]{2,}/gi) ?? []
  return [...new Set(trouvees.map((email) => email.toLowerCase()))]
}
