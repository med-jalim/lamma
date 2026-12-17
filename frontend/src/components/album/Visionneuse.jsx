import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, Flag, Heart, Trash2, X } from 'lucide-react'
import api from '../../api/client'
import { messageGeneral } from '../../api/erreurs'
import Avatar from '../Avatar'

// Les boutons ronds de la visionneuse (sur fond sombre), 44 px pour le doigt
const classeBouton = 'grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-creme/80 transition hover:bg-creme/10 hover:text-creme'

/*
  MED-04 et MED-05 : la visionneuse en plein écran.
  Comme Fenetre, elle utilise <dialog> et showModal() : Échap ferme, le focus reste dedans.
  - medias : tous les médias de l'album ; rang : celui qui est affiché (null = fermée)
  - onChanger(rang) : passer au média précédent ou suivant
  - onAime(id, { j_aime, nb_likes }) : met à jour le compteur dans la grille aussi
  - onSupprimer(media) : demande la confirmation à la page (FenetreConfirmation)
*/
function Visionneuse({ medias, rang, onChanger, onFermer, onAime, onSupprimer }) {
  const fenetre = useRef(null)
  const [signalement, setSignalement] = useState(null) // null, ou { motif, enCours, message, erreur }
  const debutGlissement = useRef(null) // sur téléphone : où le doigt s'est posé (en pixels)
  const media = rang === null ? null : medias[rang]

  useEffect(() => {
    const dialogue = fenetre.current
    if (media && !dialogue.open) {
      dialogue.showModal()
    } else if (!media && dialogue.open) {
      dialogue.close()
    }
  }, [media])

  /*
    Flèches gauche et droite du clavier pour passer d'un média à l'autre.
    On écoute toute la fenêtre (et pas seulement la visionneuse) : après l'envoi d'un signalement,
    le formulaire disparaît et le focus quitte la visionneuse ; les flèches doivent marcher quand même.
  */
  useEffect(() => {
    if (rang === null) {
      return
    }
    function clavier(evenement) {
      const ailleurs = evenement.target !== document.body && !fenetre.current.contains(evenement.target)
      if (ailleurs || evenement.target.tagName === 'TEXTAREA') {
        return // une autre fenêtre est ouverte par-dessus, ou on écrit un motif
      }
      if (evenement.key === 'ArrowLeft' && rang > 0) {
        setSignalement(null)
        onChanger(rang - 1)
      }
      if (evenement.key === 'ArrowRight' && rang < medias.length - 1) {
        setSignalement(null)
        onChanger(rang + 1)
      }
    }
    window.addEventListener('keydown', clavier)
    return () => window.removeEventListener('keydown', clavier) // on arrête d'écouter à la fermeture
  }, [rang, medias.length, onChanger])

  if (!media) {
    return <dialog ref={fenetre} onClose={onFermer} className="hidden" />
  }

  const precedent = rang > 0 ? rang - 1 : null
  const suivant = rang < medias.length - 1 ? rang + 1 : null

  function changer(nouveauRang) {
    if (nouveauRang !== null) {
      setSignalement(null) // le formulaire de signalement concerne le média affiché
      onChanger(nouveauRang)
    }
  }

  // Sur téléphone : glisser vers la gauche montre le suivant, vers la droite le précédent (50 px au moins)
  function finGlissement(evenement) {
    const distance = evenement.changedTouches[0].clientX - debutGlissement.current
    if (distance < -50) changer(suivant)
    if (distance > 50) changer(precedent)
  }

  async function aimer() {
    const reponse = await api.post(`/medias/${media.id}/aimer`)
    onAime(media.id, reponse.data)
  }

  // Le serveur renvoie une adresse temporaire qui fait télécharger le fichier d'origine
  async function telecharger() {
    const reponse = await api.get(`/medias/${media.id}/telecharger`)
    window.location.href = reponse.data.adresse
  }

  async function signaler(evenement) {
    evenement.preventDefault()
    setSignalement((avant) => ({ ...avant, enCours: true, erreur: null }))
    try {
      const reponse = await api.post(`/medias/${media.id}/signaler`, { motif: signalement.motif })
      setSignalement({ message: reponse.data.message })
    } catch (erreur) {
      setSignalement((avant) => ({ ...avant, enCours: false, erreur: messageGeneral(erreur) }))
    }
  }

  const date = new Date(media.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })

  return (
    <dialog ref={fenetre} onClose={onFermer} aria-label="Visionneuse de l'album"
      className="m-0 h-dvh max-h-none w-full max-w-none bg-encre p-0 text-creme backdrop:bg-encre">
      <div className="flex h-full flex-col">
        {/* En haut : la position et la croix */}
        <div className="flex items-center justify-between px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <p className="pl-2 text-sm tabular-nums text-creme/60">{rang + 1} / {medias.length}</p>
          <button type="button" onClick={() => fenetre.current.close()} aria-label="Fermer" className={classeBouton}><X size={22} /></button>
        </div>

        {/* Au milieu : la photo ou la vidéo, avec les flèches */}
        <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16"
          onTouchStart={(e) => { debutGlissement.current = e.touches[0].clientX }} onTouchEnd={finGlissement}>
          {/* Les dimensions d'une photo envoyée par un invité ne sont pas connues : elle s'ajuste à l'écran (object-contain).
              Une vidéo de famille n'a pas de sous-titres à proposer. */}
          {media.type === 'photo'
            // ux-lint-disable-next-line img-no-dimensions
            ? <img key={media.id} src={media.fichier} alt={`Photo partagée par ${media.auteur.prenom}`} className="apparaitre max-h-full max-w-full object-contain" />
            // ux-lint-disable-next-line video-without-captions
            : <video key={media.id} src={media.fichier} controls playsInline className="max-h-full max-w-full" />}

          {precedent !== null && (
            <button type="button" onClick={() => changer(precedent)} aria-label="Média précédent"
              className={`${classeBouton} absolute left-2 top-1/2 -translate-y-1/2 bg-encre/50 max-sm:hidden`}>
              <ChevronLeft size={26} />
            </button>
          )}
          {suivant !== null && (
            <button type="button" onClick={() => changer(suivant)} aria-label="Média suivant"
              className={`${classeBouton} absolute right-2 top-1/2 -translate-y-1/2 bg-encre/50 max-sm:hidden`}>
              <ChevronRight size={26} />
            </button>
          )}
        </div>

        {/* En bas : qui l'a partagé, puis les actions */}
        <div className="px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          {signalement && (
            signalement.message ? (
              <p role="status" className="mx-auto mb-3 max-w-md rounded-2xl bg-creme/10 p-3 text-center text-sm">{signalement.message}</p>
            ) : (
              <form onSubmit={signaler} className="mx-auto mb-3 max-w-md rounded-2xl bg-creme/10 p-3">
                <label htmlFor="motif" className="text-sm font-medium">Pourquoi signalez-vous ce fichier ?</label>
                <textarea id="motif" rows={2} maxLength={500} value={signalement.motif ?? ''} autoFocus
                  onChange={(e) => setSignalement((avant) => ({ ...avant, motif: e.target.value }))}
                  className="mt-2 w-full resize-none rounded-xl bg-creme p-3 text-sm text-encre outline-none" />
                {signalement.erreur && <p className="mt-1 text-sm text-orange">{signalement.erreur}</p>}
                <div className="mt-2 flex justify-end gap-2">
                  <button type="button" onClick={() => setSignalement(null)} className="h-10 cursor-pointer rounded-xl px-4 text-sm hover:bg-creme/10">Annuler</button>
                  <button type="submit" disabled={signalement.enCours} className="h-10 cursor-pointer rounded-xl bg-orange px-4 text-sm font-medium text-encre disabled:opacity-60">Envoyer</button>
                </div>
              </form>
            )
          )}

          <div className="mx-auto flex max-w-3xl items-center gap-2">
            <Avatar utilisateur={media.auteur} taille="size-9" />
            <p className="min-w-0 flex-1 truncate text-sm">
              <span className="font-medium">{media.est_a_moi ? 'Vous' : media.auteur.prenom}</span>
              <span className="text-creme/60"> · {date}</span>
            </p>

            <button type="button" onClick={aimer} aria-pressed={media.j_aime} aria-label={media.j_aime ? 'Je n\'aime plus' : 'J\'aime'}
              className="flex h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-creme/80 transition hover:bg-creme/10 active:scale-95">
              <Heart size={20} className={media.j_aime ? 'fill-orange text-orange' : ''} />
              <span className="text-sm tabular-nums">{media.nb_likes}</span>
            </button>
            <button type="button" onClick={telecharger} aria-label="Télécharger" className={classeBouton}><Download size={20} /></button>
            {!media.est_a_moi && !signalement && (
              <button type="button" onClick={() => setSignalement({ motif: '' })} aria-label="Signaler" className={classeBouton}><Flag size={20} /></button>
            )}
            {media.peut_supprimer && (
              <button type="button" onClick={() => onSupprimer(media)} aria-label="Supprimer" className={classeBouton}><Trash2 size={20} /></button>
            )}
          </div>
        </div>
      </div>
    </dialog>
  )
}

export default Visionneuse
