/*
  Calculs du calendrier (DSH-02). Les semaines commencent le lundi, comme au Maroc et en France.
  « reference » est une date quelconque du mois (ou de la semaine) affiché.
*/

// « 2027-01-15 » : une clé simple pour comparer des jours (sans les heures)
export function cleJour(date) {
  const deux = (nombre) => String(nombre).padStart(2, '0')
  return `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`
}

// Le lundi de la semaine d'une date. getDay() donne 0 pour dimanche, 1 pour lundi... 6 pour samedi.
export function debutSemaine(date) {
  const lundi = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const ecart = (lundi.getDay() + 6) % 7 // nombre de jours depuis lundi (dimanche → 6)
  lundi.setDate(lundi.getDate() - ecart)
  return lundi
}

/*
  Les jours à afficher :
  - mode « semaine » : les 7 jours de la semaine
  - mode « mois » : de lundi avant le 1er jusqu'au dimanche après le dernier jour (des semaines entières)
*/
export function joursAffiches(reference, mode) {
  let premier = debutSemaine(reference)
  let nombre = 7

  if (mode === 'mois') {
    premier = debutSemaine(new Date(reference.getFullYear(), reference.getMonth(), 1))
    const dernierDuMois = new Date(reference.getFullYear(), reference.getMonth() + 1, 0)
    const dimancheApres = debutSemaine(dernierDuMois)
    dimancheApres.setDate(dimancheApres.getDate() + 6)
    nombre = Math.round((dimancheApres - premier) / 86400000) + 1 // 86 400 000 ms = un jour
  }

  return Array.from({ length: nombre }, (_, i) => {
    const jour = new Date(premier)
    jour.setDate(premier.getDate() + i)
    return jour
  })
}

// Avancer (sens = 1) ou reculer (sens = -1) d'un mois ou d'une semaine
export function deplacer(reference, mode, sens) {
  if (mode === 'mois') {
    return new Date(reference.getFullYear(), reference.getMonth() + sens, 1)
  }
  const date = new Date(reference)
  date.setDate(date.getDate() + 7 * sens)
  return date
}

// Le titre de la période : « janvier 2027 », ou « 11 – 17 janv. 2027 » pour une semaine
export function titrePeriode(reference, mode) {
  if (mode === 'mois') {
    return reference.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  }
  const jours = joursAffiches(reference, 'semaine')
  const debut = jours[0].toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
  const fin = jours[6].toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
  return `${debut} – ${fin}`
}
