import { Link } from 'react-router-dom'
import { Copy, Send, UserPlus } from 'lucide-react'
import Bouton from '../Bouton'
import AFaire from './AFaire'
import CartesApercu from './CartesApercu'
import TuilesSections from './TuilesSections'
import { deQui } from '../../utils/pluriel'
import { estActif, estModifiable } from '../../utils/sectionsEvenement'

// Le mot de l'organisateur. Un long texte est coupé à cinq lignes : la suite se lit dans « Infos »
function Description({ evenement, onOuvrir }) {
  if (!evenement.description) {
    return evenement.role !== 'invite' && estModifiable(evenement)
      ? <Link to={`/evenements/${evenement.id}/modifier`} className="font-medium text-menthe hover:underline">Ajouter un mot pour les invités</Link>
      : <p className="text-encre/70">Pas encore de description.</p>
  }
  return (
    <>
      <p className="line-clamp-5 whitespace-pre-line text-pretty break-words leading-relaxed">{evenement.description}</p>
      {evenement.description.length > 250 && (
        <button type="button" onClick={() => onOuvrir('details')}
          className="mt-1 cursor-pointer py-1 text-sm font-medium text-menthe hover:underline">Lire la suite</button>
      )}
    </>
  )
}

/*
  La première section de la page : l'essentiel d'un coup d'œil.
  1. le mot de l'organisateur (et, sur ordinateur, le bouton pour publier ou inviter)
  2. ce qu'il y a à faire maintenant
  3. les autres sections : des tuiles sur téléphone, des cartes avec un extrait sur ordinateur
*/
function Apercu({ evenement, apercu, sections, publication, onPublier, onInviter, onCopierLien, onPrendre, onOuvrir }) {
  return (
    <div className="space-y-4">
      {evenement.role === 'invite' ? (
        <section aria-labelledby="titre-mot" className="rounded-3xl bg-creme p-5 sm:p-6">
          <h2 id="titre-mot" className="mb-2 font-titre text-2xl">Le mot {deQui(evenement.organisateur.prenom)}</h2>
          <Description evenement={evenement} onOuvrir={onOuvrir} />
        </section>
      ) : (
        // Seulement sur ordinateur : sur téléphone, ces boutons sont dans la fiche et la description dans « Infos et équipe »
        <section aria-label="Description" className="hidden items-center gap-6 rounded-3xl bg-creme p-6 lg:flex">
          <div className="min-w-0 flex-1">
            <Description evenement={evenement} onOuvrir={onOuvrir} />
            {evenement.statut === 'brouillon' && (
              <p className="mt-1 text-sm text-encre/70">C'est encore un brouillon : publiez-le pour inviter vos proches.</p>
            )}
          </div>
          {estModifiable(evenement) && (
            <div className="shrink-0 space-y-2">
              {evenement.statut === 'brouillon'
                ? <Bouton type="button" onClick={onPublier} enCours={publication}><Send size={18} aria-hidden="true" /> Publier</Bouton>
                : <Bouton type="button" onClick={onInviter}><UserPlus size={18} aria-hidden="true" /> Inviter des proches</Bouton>}
              {estActif(evenement) && evenement.visibilite === 'lien' && (
                <Bouton type="button" variante="secondaire" onClick={onCopierLien}><Copy size={18} aria-hidden="true" /> Copier le lien</Bouton>
              )}
            </div>
          )}
        </section>
      )}

      <AFaire evenement={evenement} apercu={apercu} onInviter={onInviter} onOuvrir={onOuvrir} />
      <TuilesSections sections={sections} apercu={apercu} evenement={evenement} onOuvrir={onOuvrir} />
      <CartesApercu apercu={apercu} onOuvrir={onOuvrir} onPrendre={onPrendre} />
    </div>
  )
}

export default Apercu
