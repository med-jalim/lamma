import { useState } from 'react'
import { Flag, Pin, PinOff, Reply, Trash2 } from 'lucide-react'
import api from '../../api/client'
import { messageGeneral } from '../../api/erreurs'
import Avatar from '../Avatar'
import { ilYa } from '../../utils/dates'

const classeAction = 'flex min-h-9 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-medium text-encre/55 transition hover:bg-encre/5 hover:text-encre'

// Met en valeur les « @Prénom » des personnes citées (le reste du texte est affiché tel quel)
function TexteAvecMentions({ contenu, mentions }) {
  if (mentions.length === 0) {
    return contenu
  }
  // Les prénoms peuvent contenir des caractères spéciaux pour une expression régulière : on les protège
  const prenoms = mentions.map((personne) => personne.prenom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const morceaux = contenu.split(new RegExp(`(@(?:${prenoms.join('|')}))`, 'g'))
  // split avec des parenthèses garde les « @Prénom » : ils sont aux places impaires
  return morceaux.map((morceau, rang) => (rang % 2 === 1
    ? <span key={rang} className="rounded bg-menthe-pale px-0.5 font-medium text-menthe">{morceau}</span>
    : morceau))
}

/*
  Un message de la conversation (COM-01), et ses actions :
  - Répondre (seulement sous un message principal : un seul niveau de réponse)
  - Épingler (COM-02 : organisateurs, messages principaux de l'événement)
  - Signaler (le message d'un autre) et Supprimer (l'auteur ou un organisateur)
  - commentaire : la donnée de l'API ; estReponse : affiché en retrait sous son parent
  - peutEpingler, onRepondre, onEpingler, onSupprimer : décidés par la conversation
*/
function Message({ commentaire, estReponse = false, peutEpingler = false, onRepondre, onEpingler, onSupprimer }) {
  const [signalement, setSignalement] = useState(null) // null, ou { motif, enCours, message, erreur }

  async function signaler(evenement) {
    evenement.preventDefault()
    setSignalement((avant) => ({ ...avant, enCours: true, erreur: null }))
    try {
      const reponse = await api.post(`/commentaires/${commentaire.id}/signaler`, { motif: signalement.motif })
      setSignalement({ message: reponse.data.message })
    } catch (erreur) {
      setSignalement((avant) => ({ ...avant, enCours: false, erreur: messageGeneral(erreur) || 'Dites en quelques mots ce qui ne va pas.' }))
    }
  }

  const { auteur } = commentaire

  return (
    <article className="flex gap-3">
      <Avatar utilisateur={auteur} taille={estReponse ? 'size-8' : 'size-10'} />
      <div className="min-w-0 flex-1">
        <div className={`rounded-2xl rounded-tl-md px-4 py-3 ${commentaire.epingle ? 'bg-orange/10 ring-1 ring-orange/30' : 'bg-creme'}`}>
          <p className="flex flex-wrap items-center gap-x-2 text-sm">
            <span className="font-medium">{commentaire.est_a_moi ? 'Vous' : `${auteur.prenom} ${auteur.nom}`}</span>
            <time dateTime={commentaire.date} className="text-xs text-encre/50">{ilYa(commentaire.date)}</time>
            {commentaire.epingle && (
              <span className="flex items-center gap-1 rounded-full bg-orange/15 px-2 py-0.5 text-xs font-medium text-orange-fonce">
                <Pin size={12} aria-hidden="true" /> Épinglé
              </span>
            )}
          </p>
          <p className="mt-1 whitespace-pre-line break-words text-pretty text-sm leading-relaxed">
            <TexteAvecMentions contenu={commentaire.contenu} mentions={commentaire.mentions} />
          </p>
        </div>

        {/* Les actions, discrètes, sous la bulle */}
        <div className="mt-0.5 flex flex-wrap items-center">
          {!estReponse && onRepondre && (
            <button type="button" onClick={onRepondre} className={classeAction}><Reply size={14} aria-hidden="true" /> Répondre</button>
          )}
          {peutEpingler && (
            <button type="button" onClick={onEpingler} className={classeAction}>
              {commentaire.epingle ? <><PinOff size={14} aria-hidden="true" /> Détacher</> : <><Pin size={14} aria-hidden="true" /> Épingler</>}
            </button>
          )}
          {!commentaire.est_a_moi && !signalement && (
            <button type="button" onClick={() => setSignalement({ motif: '' })} className={classeAction}><Flag size={14} aria-hidden="true" /> Signaler</button>
          )}
          {commentaire.peut_supprimer && (
            <button type="button" onClick={onSupprimer} className={classeAction}><Trash2 size={14} aria-hidden="true" /> Supprimer</button>
          )}
        </div>

        {signalement && (
          signalement.message ? (
            <p role="status" className="mt-1 rounded-xl bg-menthe-pale px-3 py-2 text-sm text-menthe">{signalement.message}</p>
          ) : (
            <form onSubmit={signaler} className="mt-1 rounded-2xl bg-creme p-3">
              <label htmlFor={`motif-${commentaire.id}`} className="text-sm font-medium">Pourquoi signalez-vous ce message ?</label>
              <textarea id={`motif-${commentaire.id}`} rows={2} maxLength={500} value={signalement.motif ?? ''} autoFocus
                onChange={(e) => setSignalement((avant) => ({ ...avant, motif: e.target.value }))}
                className="mt-2 w-full resize-none rounded-xl border-2 border-encre/10 bg-creme p-2 text-sm outline-none focus:border-menthe" />
              {signalement.erreur && <p className="mt-1 text-sm text-grenade">{signalement.erreur}</p>}
              <div className="mt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setSignalement(null)} className="h-10 cursor-pointer rounded-xl px-4 text-sm hover:bg-encre/5">Annuler</button>
                <button type="submit" disabled={signalement.enCours} className="h-10 cursor-pointer rounded-xl bg-encre px-4 text-sm font-medium text-creme disabled:opacity-60">Envoyer</button>
              </div>
            </form>
          )
        )}
      </div>
    </article>
  )
}

export default Message
