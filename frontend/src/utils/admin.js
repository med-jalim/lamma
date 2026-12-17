/*
  Petits outils de l'espace administration (ADM).
*/

// ADM-04 : ce que veut dire chaque action du journal, en français
export const ACTIONS_JOURNAL = {
  compte_suspendu: 'a suspendu un compte',
  compte_reactive: 'a réactivé un compte',
  compte_supprime: 'a supprimé un compte',
  contenu_masque: 'a masqué un contenu signalé',
  signalement_rejete: 'a laissé en ligne un contenu signalé',
  donnees_exportees: 'a téléchargé ses données',
  mot_de_passe_reinitialise: 'a changé son mot de passe',
  role_admin_donne: 'est devenu administrateur',
}

// ADM-03 : une taille en octets écrite pour un humain (« 12,4 Mo »)
export function tailleLisible(octets) {
  const unites = ['octets', 'Ko', 'Mo', 'Go']
  let taille = octets
  let unite = 0
  while (taille >= 1024 && unite < unites.length - 1) {
    taille = taille / 1024
    unite++
  }
  const chiffres = unite === 0 ? 0 : 1 // pas de virgule pour les octets
  return `${taille.toLocaleString('fr-FR', { maximumFractionDigits: chiffres })} ${unites[unite]}`
}

// Les statuts d'événement, dans l'ordre de leur vie, pour la répartition de la vue d'ensemble
export const STATUTS_EVENEMENT = [
  { cle: 'brouillon', libelle: 'Brouillons' },
  { cle: 'publie', libelle: 'Publiés' },
  { cle: 'en_cours', libelle: 'En cours' },
  { cle: 'termine', libelle: 'Terminés' },
  { cle: 'annule', libelle: 'Annulés' },
  { cle: 'archive', libelle: 'Archivés' },
]
