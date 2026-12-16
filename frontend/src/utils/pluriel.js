/*
  Accorde un mot avec un nombre, pour éviter les « place(s) ».
  Exemple : pluriel(1, 'place confirmée', 'places confirmées') → « 1 place confirmée »
            pluriel(3, 'place confirmée', 'places confirmées') → « 3 places confirmées »
  En français, 0 et 1 s'écrivent au singulier.
*/
export function pluriel(nombre, singulier, plurielDuMot) {
  return `${nombre} ${accord(nombre, singulier, plurielDuMot)}`
}

// Le mot seul, sans le nombre : accord(2, 'tâche', 'tâches') → « tâches »
export function accord(nombre, singulier, plurielDuMot) {
  return nombre > 1 ? plurielDuMot : singulier
}
