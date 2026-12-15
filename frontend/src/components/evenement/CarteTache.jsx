import { useRef } from 'react'
import { animate } from 'animejs'
import { CalendarClock, Check, Hand, Pencil, Trash2, Undo2, UserRound } from 'lucide-react'
import ListeDeroulante from '../ListeDeroulante'
import { dateCourte } from '../../utils/dates'
import { enOptions, estEnRetard, estFinie, priorites, statuts } from '../../utils/taches'
import { mouvementReduit } from '../../utils/mouvement'

/*
  Une tâche, dans la vue liste ou dans une colonne.
  Les droits viennent de la page : peutGerer (organisateur), peutPrendre (participant),
  modifiable (faux si l'événement est terminé ou annulé).
  Les fonctions on... envoient la demande au serveur (voir Taches.jsx).
*/
function CarteTache({ tache, peutGerer, peutPrendre, modifiable, compacte = false, onStatut, onPrendre, onLiberer, onModifier, onSupprimer }) {
  const coche = useRef(null)

  // TAC-03 : l'organisateur ou le responsable de la tâche peut changer son statut
  const peutChanger = modifiable && (peutGerer || tache.est_a_moi)
  const finie = estFinie(tache)
  const enRetard = estEnRetard(tache)
  // TAC-02 : on peut prendre une tâche libre qui reste à faire
  const prenable = peutPrendre && !tache.responsable && !finie

  // Le rond à gauche : un clic termine la tâche (ou la remet « à faire »)
  function basculer() {
    const terminer = tache.statut !== 'terminee'
    if (terminer && !mouvementReduit()) {
      // Petit « pop » du rond quand on termine une tâche
      animate(coche.current, { scale: [0.6, 1.25, 1], duration: 450, ease: 'outBack(2)' })
    }
    onStatut(tache, terminer ? 'terminee' : 'a_faire')
  }

  const boutonsGestion = (
    <div className="flex shrink-0 gap-1">
      <button type="button" onClick={() => onModifier(tache)} aria-label={`Modifier ${tache.titre}`}
        className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-encre/50 hover:bg-encre/5 hover:text-encre">
        <Pencil size={16} />
      </button>
      <button type="button" onClick={() => onSupprimer(tache)} aria-label={`Supprimer ${tache.titre}`}
        className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-encre/50 hover:bg-grenade/10 hover:text-grenade">
        <Trash2 size={16} />
      </button>
    </div>
  )

  return (
    <article className={`carte-tache rounded-2xl border-2 bg-creme p-4 transition-colors
      ${enRetard ? 'border-grenade/40' : 'border-encre/5'} ${finie ? 'opacity-70' : ''}`}>
      <div className="flex items-start gap-3">
        <button
          ref={coche}
          type="button"
          onClick={basculer}
          disabled={!peutChanger}
          aria-pressed={tache.statut === 'terminee'}
          aria-label={`Terminée : ${tache.titre}`}
          className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition-colors
            enabled:cursor-pointer disabled:cursor-default
            ${tache.statut === 'terminee' ? 'border-menthe bg-menthe text-creme' : 'border-encre/20 enabled:hover:border-menthe'}`}
        >
          {tache.statut === 'terminee' && <Check size={16} strokeWidth={3} />}
        </button>

        <div className="min-w-0 flex-1">
          <h3 className={`font-medium leading-snug ${finie ? 'line-through decoration-encre/40' : ''}`}>{tache.titre}</h3>
          {tache.description && !compacte && <p className="mt-1 whitespace-pre-line text-sm text-encre/60">{tache.description}</p>}

          {/* Les informations : statut, échéance, priorité, responsable */}
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            {/* Dans une colonne, le statut est déjà écrit en haut de la colonne */}
            {!compacte && <span className={`rounded-full px-2.5 py-1 font-medium ${statuts[tache.statut].couleur}`}>{statuts[tache.statut].libelle}</span>}
            {tache.echeance && (
              <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 ${enRetard ? 'bg-grenade/10 font-medium text-grenade' : 'bg-encre/5 text-encre/70'}`}>
                <CalendarClock size={13} /> {enRetard && 'En retard · '}{dateCourte(tache.echeance)}
              </span>
            )}
            {tache.priorite !== 'normale' && (
              <span className={`rounded-full px-2.5 py-1 font-medium ${priorites[tache.priorite].couleur}`}>{priorites[tache.priorite].libelle}</span>
            )}
            <span className="flex items-center gap-1 rounded-full bg-encre/5 px-2.5 py-1 text-encre/70">
              <UserRound size={13} />
              {tache.responsable ? (tache.est_a_moi ? 'Vous' : `${tache.responsable.prenom} ${tache.responsable.nom}`) : 'Libre'}
            </span>
          </div>
        </div>

        {/* Organisateurs : modifier et supprimer (en bas de la carte dans une colonne, faute de place) */}
        {peutGerer && modifiable && !compacte && boutonsGestion}
      </div>

      {/* Les actions du bas : statut, « Je m'en occupe », rendre la tâche */}
      {modifiable && (peutChanger || prenable || tache.est_a_moi || (peutGerer && compacte)) && (
        <div className={`mt-3 flex gap-2 ${compacte ? 'flex-col' : 'flex-wrap items-center pl-10'}`}>
          {peutChanger && (
            <div className={compacte ? '' : 'w-40'}>
              <ListeDeroulante label="Statut" valeur={tache.statut} options={enOptions(statuts)}
                onChange={(statut) => onStatut(tache, statut)} />
            </div>
          )}
          {prenable && (
            <button type="button" onClick={() => onPrendre(tache)}
              className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-orange px-4 text-sm font-medium text-encre hover:bg-orange-fonce">
              <Hand size={16} /> Je m'en occupe
            </button>
          )}
          {tache.est_a_moi && (
            <button type="button" onClick={() => onLiberer(tache)}
              className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-3 text-sm text-encre/60 hover:bg-encre/5 hover:text-encre">
              <Undo2 size={16} /> Rendre la tâche
            </button>
          )}
          {peutGerer && compacte && boutonsGestion}
        </div>
      )}
    </article>
  )
}

export default CarteTache
