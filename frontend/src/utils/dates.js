/*
  Affichage des dates en français.
  L'API renvoie les dates au format « 2027-01-10T19:00 » (heure du Maroc).
*/

// « samedi 10 janvier 2027 à 19:00 »
export function dateLongue(texte) {
  if (!texte) return 'Date à définir'
  const date = new Date(texte)
  const jour = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const heure = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  return `${jour} à ${heure}`
}

// Pour le bloc date des cartes : { jour: "10", mois: "janv." }
export function jourEtMois(texte) {
  if (!texte) return null
  const date = new Date(texte)
  return {
    jour: date.toLocaleDateString('fr-FR', { day: '2-digit' }),
    mois: date.toLocaleDateString('fr-FR', { month: 'short' }),
  }
}

// Ajoute des heures à une date « 2027-01-10T19:00 » et renvoie le même format : « 2027-01-10T23:00 »
export function ajouterHeures(texte, heures) {
  const date = new Date(texte)
  date.setHours(date.getHours() + heures)
  const deux = (nombre) => String(nombre).padStart(2, '0')
  return `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}T${deux(date.getHours())}:${deux(date.getMinutes())}`
}

// Version courte pour les champs : « dim. 27 déc. 2026 à 19:00 »
export function dateCourte(texte) {
  const date = new Date(texte)
  const jour = date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
  const heure = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  return `${jour} à ${heure}`
}

// Combien de temps avant l'événement : « Aujourd'hui », « Demain », « Dans 12 jours »… (null si c'est passé)
export function tempsRestant(texte) {
  if (!texte) return null
  // On compare des jours entiers (à minuit), pour que « demain 9h » soit bien « Demain »
  const jourEvenement = new Date(texte).setHours(0, 0, 0, 0)
  const aujourdhui = new Date().setHours(0, 0, 0, 0)
  const jours = Math.round((jourEvenement - aujourdhui) / 86400000) // 86 400 000 ms = un jour

  if (jours < 0) return null
  if (jours === 0) return "Aujourd'hui"
  if (jours === 1) return 'Demain'
  return `Dans ${jours} jours`
}
