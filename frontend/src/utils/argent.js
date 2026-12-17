/*
  Affichage de l'argent en français : argent(1500, 'MAD') → « 1 500 MAD », argent(49.9, 'EUR') → « 49,90 € ».
  Les centimes ne s'affichent que s'il y en a (un montant rond reste lisible).
*/
export function argent(montant, devise = 'MAD') {
  const avecCentimes = Math.round(montant * 100) % 100 !== 0
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: devise,
    minimumFractionDigits: avecCentimes ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(montant)
}

// « 2026-12-18 » → « 18 déc. » (pour les listes de dépenses)
export function jourCourt(texte) {
  const [annee, mois, jour] = texte.split('-').map(Number)
  return new Date(annee, mois - 1, jour).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

// La date du jour au format de l'API : « 2026-12-17 »
export function aujourdhui() {
  const maintenant = new Date()
  return [maintenant.getFullYear(), maintenant.getMonth() + 1, maintenant.getDate()]
    .map((nombre) => String(nombre).padStart(2, '0')).join('-')
}

// Ce que la personne tape (« 49,90 ») devient un nombre (49.9) ; NaN si ce n'est pas un nombre
export function lireMontant(texte) {
  return Number(String(texte).replace(',', '.').replace(/\s/g, ''))
}
