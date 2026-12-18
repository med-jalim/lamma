import { useEffect, useId, useRef } from 'react'
import { createTimeline } from 'animejs'
import { Trash2 } from 'lucide-react'
import Bouton from './Bouton'
import { mouvementReduit } from '../utils/mouvement'

/*
  Fenêtre de confirmation de Lamma (remplace le window.confirm() gris du navigateur).
  Elle utilise la balise <dialog> et showModal() : le navigateur gère déjà
  le fond qui bloque la page, la touche Échap et le focus qui reste dans la fenêtre.

  - ouverte : vrai pour l'afficher
  - titre, texte : la question posée
  - libelle : le texte du bouton qui confirme (ex. « Retirer »)
  - Icone : l'icône dans le rond (une poubelle par défaut)
  - variante : 'danger' (rouge, par défaut) ou 'principal' pour une action qui ne détruit rien
  - enCours : pendant l'envoi au serveur, le bouton tourne
  - onConfirmer, onAnnuler : ce qui se passe après le choix

  Exemple :
    <FenetreConfirmation ouverte={!!aRetirer} titre="Retirer cet invité ?" libelle="Retirer"
      onConfirmer={retirer} onAnnuler={() => setARetirer(null)} />
*/
function FenetreConfirmation({ ouverte, titre, texte, libelle = 'Confirmer', Icone = Trash2, variante = 'danger', enCours = false, onConfirmer, onAnnuler }) {
  const fenetre = useRef(null)
  // Identifiant unique : une page peut contenir plusieurs fenêtres de confirmation
  const id = useId()

  useEffect(() => {
    const dialogue = fenetre.current
    if (ouverte && !dialogue.open) {
      dialogue.showModal() // le focus va sur le premier bouton : « Annuler », le choix sans risque
      if (!mouvementReduit()) {
        // La carte monte en rebondissant, puis le rond de l'icône « tremble » pour attirer l'œil
        createTimeline()
          .add(dialogue.querySelector('.carte'), { y: [40, 0], scale: [0.9, 1], opacity: [0, 1], duration: 550, ease: 'outBack(1.6)' }, 0)
          .add(dialogue.querySelector('.bulle'), { scale: [0, 1], rotate: [-90, 0], duration: 500, ease: 'outBack(2.4)' }, 120)
          .add(dialogue.querySelector('.bulle'), { rotate: [0, -12, 12, -8, 8, 0], duration: 500, ease: 'inOutSine' }, 600)
      }
    }
    if (!ouverte && dialogue.open) {
      dialogue.close()
    }
  }, [ouverte])

  return (
    <dialog
      ref={fenetre}
      aria-labelledby={`${id}-titre`}
      aria-describedby={texte ? `${id}-texte` : undefined}
      // Échap : le navigateur fermerait tout seul ; on passe par onAnnuler pour garder React à jour
      onCancel={(evenement) => { evenement.preventDefault(); onAnnuler() }}
      // Un clic sur le fond sombre (en dehors de la carte) annule aussi
      onClick={(evenement) => evenement.target === fenetre.current && onAnnuler()}
      className="m-auto w-[min(92vw,26rem)] bg-transparent p-0 backdrop:bg-encre/45 backdrop:backdrop-blur-sm"
    >
      <div className="carte rounded-3xl bg-creme p-6 text-encre shadow-2xl sm:p-7">
        <span className={`bulle grid h-12 w-12 place-items-center rounded-full ${variante === 'danger' ? 'bg-grenade/10 text-grenade' : 'bg-menthe/10 text-menthe'}`}>
          <Icone size={22} />
        </span>
        <h2 id={`${id}-titre`} className="mt-4 font-titre text-2xl leading-tight">{titre}</h2>
        {texte && <p id={`${id}-texte`} className="mt-2 text-encre/70">{texte}</p>}

        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <Bouton type="button" variante="secondaire" onClick={onAnnuler}>Annuler</Bouton>
          <Bouton type="button" variante={variante} enCours={enCours} onClick={onConfirmer}>{libelle}</Bouton>
        </div>
      </div>
    </dialog>
  )
}

export default FenetreConfirmation
