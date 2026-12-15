import { animate } from 'animejs'
import { mouvementReduit } from './mouvement'

// Les couleurs de Lamma pour les confettis
const couleurs = ['#F07A1E', '#2F7D5B', '#C8323C', '#FBF7F0', '#1F2A1A']

// Un nombre au hasard entre min et max
function auHasard(min, max) {
  return min + Math.random() * (max - min)
}

/*
  Lance une pluie de confettis depuis un élément (un bouton, une carte...), pour fêter quelque chose.
  Chaque confetti est un petit carré ou rond ajouté à la page, animé par anime.js
  (il monte, retombe en tournant et disparaît), puis retiré de la page.
  Avec le mouvement réduit, on ne lance rien.
*/
export function lancerConfettis(element, nombre = 40) {
  if (mouvementReduit() || !element) {
    return
  }
  const depart = element.getBoundingClientRect()
  const x = depart.left + depart.width / 2
  const y = depart.top + depart.height / 2

  for (let i = 0; i < nombre; i++) {
    const confetti = document.createElement('span')
    confetti.className = 'confetti'
    confetti.style.left = `${x}px`
    confetti.style.top = `${y}px`
    confetti.style.background = couleurs[i % couleurs.length]
    confetti.style.borderRadius = i % 3 === 0 ? '999px' : '2px' // un tiers de ronds, le reste en carrés
    document.body.appendChild(confetti)

    const dx = auHasard(-220, 220) // jusqu'où il part sur le côté
    animate(confetti, {
      x: [0, dx * 0.6, dx],
      y: [0, auHasard(-260, -120), auHasard(120, 320)], // il monte, puis retombe plus bas
      rotate: [0, auHasard(-540, 540)],
      opacity: [1, 1, 0],
      duration: auHasard(1100, 1700),
      ease: 'outQuad',
      onComplete: () => confetti.remove(),
    })
  }
}
