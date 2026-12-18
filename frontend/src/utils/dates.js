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

/*
  EVT-10 : décale une date « 2027-01-31T13:00 » de n semaines, mois ou années (même calcul que le serveur).
  Pour les mois et les années, on ne « déborde » pas : le 31 janvier + 1 mois donne le 28 février.
*/
export function decalerDate(texte, frequence, n) {
  const date = new Date(texte)
  if (frequence === 'semaine') {
    date.setDate(date.getDate() + 7 * n)
    return date
  }
  const jour = date.getDate()
  date.setDate(1) // on se place au 1er du mois pour changer de mois sans déborder
  if (frequence === 'mois') date.setMonth(date.getMonth() + n)
  if (frequence === 'annee') date.setFullYear(date.getFullYear() + n)
  // Le dernier jour du mois obtenu (ex. 28 pour février 2027)
  const dernierJour = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  date.setDate(Math.min(jour, dernierJour))
  return date
}

// Depuis quand un message a été écrit : « à l'instant », « il y a 5 minutes », « hier », puis « 12 déc. »
export function ilYa(texte) {
  const secondes = Math.round((Date.now() - new Date(texte)) / 1000)
  const format = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' }) // numeric auto : « hier » plutôt que « il y a 1 jour »
  if (secondes < 60) return 'à l\'instant'
  if (secondes < 3600) return format.format(-Math.floor(secondes / 60), 'minute')
  if (secondes < 86400) return format.format(-Math.floor(secondes / 3600), 'hour')
  if (secondes < 7 * 86400) return format.format(-Math.floor(secondes / 86400), 'day')
  return new Date(texte).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

// Le jour seul, sans l'heure : « vendredi 8 janvier 2027 »
export function jourLong(texte) {
  if (!texte) return 'Date à définir'
  return new Date(texte).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

// Les heures de début et de fin : « 13:00 à 17:00 », ou « 13:00, jusqu'au dimanche 10 janvier 2027 à 11:00 » (plus d'un jour)
export function horaires(debut, fin) {
  const heure = (texte) => new Date(texte).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  if (!debut) return ''
  if (!fin) return heure(debut)
  const duree = (new Date(fin) - new Date(debut)) / 3600000 // en heures (3 600 000 ms = une heure)
  return duree < 24 ? `${heure(debut)} à ${heure(fin)}` : `${heure(debut)}, jusqu'au ${dateLongue(fin)}`
}
