import { useEffect, useId, useRef } from 'react'
import { animate, cleanInlineStyles } from 'animejs'
import { X } from 'lucide-react'
import { mouvementReduit } from '../utils/mouvement'

/*
  Fenêtre de Lamma qui s'ouvre au milieu de l'écran, par-dessus la page (une « modale »).
  Comme FenetreConfirmation, elle utilise la balise <dialog> et showModal() : le navigateur gère
  le fond qui bloque la page, la touche Échap et le focus qui reste dans la fenêtre.

  - ouverte  : vrai pour l'afficher
  - titre    : le titre de la fenêtre
  - onFermer : appelée par la croix, la touche Échap ou un clic sur le fond sombre
  - children : le contenu (par exemple un formulaire)

  Exemple :
    <Fenetre ouverte={ouverte} titre="Inviter des proches" onFermer={() => setOuverte(false)}>
      <form>…</form>
    </Fenetre>
*/
function Fenetre({ ouverte, titre, onFermer, children }) {
  const fenetre = useRef(null)
  const id = useId() // identifiant unique, pour relier le titre à la fenêtre

  useEffect(() => {
    const dialogue = fenetre.current
    if (ouverte && !dialogue.open) {
      dialogue.showModal()
      // Le curseur va directement dans le premier champ (s'il y en a un), prêt à écrire
      dialogue.querySelector('textarea, input:not([type=file])')?.focus()
      if (!mouvementReduit()) {
        // La carte monte doucement en apparaissant
        animate(dialogue.querySelector('.carte'), {
          y: [30, 0], opacity: [0, 1], duration: 350, ease: 'outQuad',
          // On efface le « transform » laissé par l'animation : sinon, sur téléphone, le calendrier
          // (position: fixed) se place par rapport à la carte au lieu de l'écran, et son bouton OK est coupé
          onComplete: cleanInlineStyles,
        })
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
      // Échap : on passe par onFermer pour que React sache que la fenêtre est fermée
      onCancel={(evenement) => { evenement.preventDefault(); onFermer() }}
      // Un clic sur le fond sombre (en dehors de la carte) ferme aussi
      onClick={(evenement) => evenement.target === fenetre.current && onFermer()}
      className="m-auto w-[min(94vw,34rem)] bg-transparent p-0 backdrop:bg-encre/45 backdrop:backdrop-blur-sm"
    >
      <div className="carte rounded-3xl bg-creme p-6 text-encre shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h2 id={`${id}-titre`} className="font-titre text-2xl leading-tight">{titre}</h2>
          <button type="button" onClick={onFermer} aria-label="Fermer"
            className="-mr-2 -mt-1 grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg text-encre/60 hover:bg-encre/5 hover:text-encre">
            <X size={20} />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </dialog>
  )
}

export default Fenetre
