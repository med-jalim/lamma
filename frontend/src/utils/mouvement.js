// Vrai si la personne a demandé à son système de réduire les animations.
// Dans ce cas, on affiche directement l'état final, sans mouvement.
export function mouvementReduit() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
