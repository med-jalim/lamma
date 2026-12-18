import { useState } from 'react'
import { CircleCheck, Lock, Trash2 } from 'lucide-react'
import Bouton from '../Bouton'
import OptionSondage from './OptionSondage'
import { TYPES_SONDAGE, texteOption } from '../../utils/sondages'
import { dateCourte } from '../../utils/dates'
import { pluriel } from '../../utils/pluriel'

const classeLien = 'flex h-11 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-encre/70 hover:bg-encre/5 hover:text-encre'

/*
  Un sondage : la question, les options à toucher, et les actions de l'organisateur.
  - onVoter(options)   : la liste complète de mes choix (ids), qui remplace l'ancienne
  - onAction(nom, option) : 'cloturer', 'appliquer' ou 'supprimer' ; la page demande confirmation
*/
function CarteSondage({ sondage, peutVoter, estOrganisateur, evenementActif, onVoter, onAction }) {
  const [envoi, setEnvoi] = useState(null)      // l'id de l'option qu'on vient de toucher
  const [detail, setDetail] = useState(false)   // « Voir qui a voté » ouvert ?
  const { libelle, Icone } = TYPES_SONDAGE[sondage.type]
  const gagnantes = sondage.options.filter((option) => option.gagnante)

  async function choisir(option) {
    const mesChoix = sondage.options.filter((o) => o.choisie).map((o) => o.id)
    let nouveaux
    if (option.choisie) {
      nouveaux = mesChoix.filter((id) => id !== option.id) // déjà choisie : on retire ce vote
    } else {
      nouveaux = sondage.choix_multiple ? [...mesChoix, option.id] : [option.id]
    }
    setEnvoi(option.id)
    await onVoter(nouveaux)
    setEnvoi(null)
  }

  // La phrase sous la question
  let consigne = sondage.choix_multiple ? 'Plusieurs réponses possibles' : 'Une seule réponse'
  if (sondage.date_cloture) consigne += ` · jusqu'au ${dateCourte(sondage.date_cloture)}`
  if (!sondage.ouvert) {
    consigne = 'Vote terminé'
    if (gagnantes.length === 0) consigne += ' · personne n\'a voté'
    if (gagnantes.length > 1) consigne += ' · égalité'
  }

  return (
    <article aria-labelledby={`sondage-${sondage.id}`} className="self-start rounded-3xl bg-creme p-5 sm:p-6">
      <p className="flex items-center gap-1.5 text-sm font-medium text-menthe">
        <Icone size={16} aria-hidden="true" /> {libelle} <span className="font-normal text-encre/60">· proposé par {sondage.createur}</span>
      </p>
      <h3 id={`sondage-${sondage.id}`} className="mt-1 text-balance break-words font-titre text-2xl leading-tight">{sondage.question}</h3>
      <p className="mt-1 text-sm text-encre/60">{consigne}</p>

      <ul className="mt-4 space-y-2">
        {sondage.options.map((option) => (
          <li key={option.id}>
            <OptionSondage sondage={sondage} option={option} votable={sondage.ouvert && peutVoter}
              enCours={envoi === option.id} bloquee={envoi !== null} onChoisir={() => choisir(option)} />
            {detail && option.votants.length > 0 && (
              <p className="px-3 pt-1 text-sm text-encre/70">{option.votants.map((personne) => personne.prenom).join(', ')}</p>
            )}
          </li>
        ))}
      </ul>

      {/* SON-03 : l'organisateur applique le résultat. En cas d'égalité, un bouton par option gagnante. */}
      {estOrganisateur && evenementActif && gagnantes.map((option) => (
        <div key={option.id} className="mt-3">
          {option.appliquee ? (
            <p className="flex items-center gap-2 rounded-xl bg-menthe-pale p-3 text-sm">
              <CircleCheck size={18} className="shrink-0 text-menthe" aria-hidden="true" /> Appliqué à l'événement
            </p>
          ) : (
            <Bouton type="button" onClick={() => onAction('appliquer', option)}>
              <span className="truncate">{gagnantes.length > 1 ? `Choisir « ${texteOption(sondage.type, option.libelle)} »` : 'Appliquer à l\'événement'}</span>
            </Bouton>
          )}
        </div>
      ))}

      <div className="-mx-2 mt-2 flex flex-wrap items-center">
        {sondage.nb_votants > 0 ? (
          <button type="button" aria-expanded={detail} onClick={() => setDetail(!detail)} className={classeLien}>
            {pluriel(sondage.nb_votants, 'votant', 'votants')} · {detail ? 'masquer' : 'voir qui'}
          </button>
        ) : (
          <p className="px-2 py-3 text-sm text-encre/60">{sondage.ouvert ? 'Pas encore de vote' : 'Aucun vote'}</p>
        )}
        {estOrganisateur && (
          <div className="ml-auto flex">
            {sondage.ouvert && (
              <button type="button" onClick={() => onAction('cloturer')} className={classeLien}>
                <Lock size={16} aria-hidden="true" /> Clôturer
              </button>
            )}
            <button type="button" onClick={() => onAction('supprimer')} aria-label={`Supprimer le sondage « ${sondage.question} »`}
              className="grid size-11 cursor-pointer place-items-center rounded-lg text-encre/50 hover:bg-grenade/10 hover:text-grenade">
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </article>
  )
}

export default CarteSondage
