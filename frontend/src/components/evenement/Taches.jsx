import { useEffect, useRef, useState } from 'react'
import { animate, stagger } from 'animejs'
import { Columns3, LayoutList, ListChecks, Plus, Sparkles } from 'lucide-react'
import api from '../../api/client'
import { messageGeneral } from '../../api/erreurs'
import Alerte from '../Alerte'
import FenetreConfirmation from '../FenetreConfirmation'
import CarteTache from './CarteTache'
import { SqueletteTaches } from '../Squelettes'
import FormulaireTache from './FormulaireTache'
import ModelesTaches from './ModelesTaches'
import { statuts } from '../../utils/taches'
import { mouvementReduit } from '../../utils/mouvement'
import { pluriel } from '../../utils/pluriel'

// Les colonnes de la vue « Colonnes » (les tâches annulées restent visibles dans la vue liste)
const colonnes = ['a_faire', 'en_cours', 'terminee']

/*
  Module Tâches (TAC-01 à TAC-05) sur la page d'un événement.
  - evenementId, categorieId : l'événement et sa catégorie (pour proposer le bon modèle)
  - peutPrendre : vrai pour un organisateur ou un invité (« Je m'en occupe »)
  - modifiable : faux si l'événement est terminé ou annulé
  Chaque action renvoie la liste à jour depuis le serveur : on la remplace simplement.
*/
function Taches({ evenementId, categorieId, peutPrendre, modifiable }) {
  const [donnees, setDonnees] = useState(null) // { taches, personnes, peut_gerer }
  const [vue, setVue] = useState('liste')      // 'liste' ou 'colonnes'
  const [edition, setEdition] = useState(null) // null, 'nouvelle', ou la tâche en cours de modification
  const [modeles, setModeles] = useState(false) // panneau des modèles ouvert ?
  const [aSupprimer, setASupprimer] = useState(null)
  const [suppressionEnCours, setSuppressionEnCours] = useState(false)
  const [message, setMessage] = useState(null) // { type, texte }
  const zone = useRef(null)

  useEffect(() => {
    api.get(`/evenements/${evenementId}/taches`).then((reponse) => setDonnees(reponse.data))
  }, [evenementId])

  // Au premier affichage, les cartes arrivent l'une après l'autre
  const premierAffichage = useRef(true)
  useEffect(() => {
    if (donnees && premierAffichage.current) {
      premierAffichage.current = false
      if (!mouvementReduit()) {
        animate(zone.current.querySelectorAll('.carte-tache'), { y: [14, 0], opacity: [0, 1], delay: stagger(50), duration: 450, ease: 'outQuad' })
      }
    }
  }, [donnees])

  // Envoie une demande au serveur, remplace la liste par la réponse, et affiche un message
  async function agir(requete, texteSucces) {
    setMessage(null)
    try {
      const reponse = await requete
      setDonnees(reponse.data)
      if (texteSucces) {
        setMessage({ type: 'succes', texte: texteSucces })
      }
    } catch (erreur) {
      setMessage({ type: 'erreur', texte: messageGeneral(erreur) })
    }
  }

  // Création ou modification : les erreurs 422 remontent jusqu'au formulaire (pas de try ici)
  async function enregistrer(champs) {
    const reponse = edition === 'nouvelle'
      ? await api.post(`/evenements/${evenementId}/taches`, champs)
      : await api.put(`/taches/${edition.id}`, champs)
    setDonnees(reponse.data)
    setMessage({ type: 'succes', texte: edition === 'nouvelle' ? 'Tâche ajoutée.' : 'Tâche modifiée.' })
    setEdition(null)
  }

  async function ajouterModele(idCategorie) {
    await agir(api.post(`/evenements/${evenementId}/taches/modele`, { categorie_id: idCategorie }), 'Les tâches du modèle ont été ajoutées.')
    setModeles(false)
  }

  async function supprimer() {
    setSuppressionEnCours(true)
    await agir(api.delete(`/taches/${aSupprimer.id}`), 'Tâche supprimée.')
    setSuppressionEnCours(false)
    setASupprimer(null)
  }

  if (!donnees) {
    return <SqueletteTaches />
  }

  const { taches, personnes, peut_gerer: peutGerer } = donnees
  const actives = taches.filter((tache) => tache.statut !== 'annulee')
  const terminees = actives.filter((tache) => tache.statut === 'terminee').length

  // Les mêmes propriétés pour toutes les cartes
  const proprietesCarte = {
    peutGerer,
    peutPrendre,
    modifiable,
    onStatut: (tache, statut) => agir(api.patch(`/taches/${tache.id}/statut`, { statut })),
    onPrendre: (tache) => agir(api.post(`/taches/${tache.id}/prendre`), `« ${tache.titre} » est pour vous. Merci !`),
    onLiberer: (tache) => agir(api.post(`/taches/${tache.id}/liberer`), `« ${tache.titre} » est de nouveau libre.`),
    onModifier: (tache) => { setModeles(false); setEdition(tache) },
    onSupprimer: setASupprimer,
  }

  return (
    <section ref={zone} className="mt-8" aria-labelledby="titre-taches">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="titre-taches" className="font-titre text-3xl">Tâches</h2>
          {actives.length > 0 && (
            <p className="mt-1 text-sm text-encre/60">{terminees} sur {pluriel(actives.length, 'tâche terminée', 'tâches terminées')}</p>
          )}
        </div>

        {/* Choix de la vue : liste ou colonnes (à faire / en cours / terminée) */}
        {taches.length > 0 && (
          <div className="flex rounded-xl bg-encre/5 p-1" role="group" aria-label="Affichage des tâches">
            {[['liste', LayoutList, 'Liste'], ['colonnes', Columns3, 'Colonnes']].map(([valeur, Icone, libelle]) => (
              <button key={valeur} type="button" onClick={() => setVue(valeur)} aria-pressed={vue === valeur}
                className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm transition-colors
                  ${vue === valeur ? 'bg-creme font-medium shadow-sm' : 'text-encre/60 hover:text-encre'}`}>
                <Icone size={16} /> {libelle}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* La barre d'avancement */}
      {actives.length > 0 && (
        <progress value={terminees} max={actives.length} aria-label="Avancement des tâches"
          className="mt-3 h-2 w-full appearance-none overflow-hidden rounded-full
            [&::-moz-progress-bar]:bg-menthe [&::-webkit-progress-bar]:bg-encre/10 [&::-webkit-progress-value]:rounded-full
            [&::-webkit-progress-value]:bg-menthe" />
      )}

      <div className="mt-5 space-y-4">
        {message && <Alerte type={message.type}>{message.texte}</Alerte>}

        {/* Organisateurs : ajouter une tâche, ou partir d'un modèle */}
        {peutGerer && modifiable && edition === null && !modeles && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setEdition('nouvelle')}
              className="flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-encre px-4 text-sm font-medium text-creme hover:bg-encre/90">
              <Plus size={18} /> Nouvelle tâche
            </button>
            <button type="button" onClick={() => setModeles(true)}
              className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-encre/10 px-4 text-sm font-medium hover:border-encre/30">
              <Sparkles size={18} className="text-orange" /> Partir d'un modèle
            </button>
          </div>
        )}

        {edition === 'nouvelle' && (
          <FormulaireTache tache={null} personnes={personnes} onEnregistrer={enregistrer} onAnnuler={() => setEdition(null)} />
        )}
        {modeles && (
          <ModelesTaches categorieId={categorieId} titresExistants={taches.map((tache) => tache.titre)}
            onAjouter={ajouterModele} onFermer={() => setModeles(false)} />
        )}

        {/* Aucune tâche */}
        {taches.length === 0 && edition === null && !modeles && (
          <div className="flex items-center gap-4 rounded-3xl border-2 border-dashed border-encre/10 p-6 text-encre/60">
            <ListChecks size={28} className="shrink-0 text-menthe" />
            <p>
              {peutGerer
                ? 'Pas encore de tâche. Ajoutez-en une, ou partez d\'un modèle pour gagner du temps.'
                : 'L\'organisateur n\'a pas encore ajouté de tâche.'}
            </p>
          </div>
        )}

        {/* Vue liste : la tâche en cours de modification devient un formulaire */}
        {vue === 'liste' && (
          <div className="space-y-3">
            {taches.map((tache) => (edition?.id === tache.id
              ? <FormulaireTache key={tache.id} tache={tache} personnes={personnes} onEnregistrer={enregistrer} onAnnuler={() => setEdition(null)} />
              : <CarteTache key={tache.id} tache={tache} {...proprietesCarte} />
            ))}
          </div>
        )}

        {/* Vue colonnes : une colonne par statut */}
        {vue === 'colonnes' && (
          <>
            {edition !== null && edition !== 'nouvelle' && (
              <FormulaireTache tache={edition} personnes={personnes} onEnregistrer={enregistrer} onAnnuler={() => setEdition(null)} />
            )}
            {/* Chaque colonne garde au moins 15rem ; s'il manque de la place, on fait défiler de côté */}
            <div className="-mx-1 grid auto-cols-[minmax(15rem,1fr)] grid-flow-col gap-4 overflow-x-auto px-1 pb-2">
              {colonnes.map((statut) => {
                const dansLaColonne = taches.filter((tache) => tache.statut === statut)
                return (
                  <div key={statut} className="rounded-3xl bg-encre/[0.03] p-3">
                    <h3 className="mb-3 flex items-center justify-between px-1 text-sm font-medium">
                      {statuts[statut].libelle}
                      <span className={`rounded-full px-2 py-0.5 text-xs ${statuts[statut].couleur}`}>{dansLaColonne.length}</span>
                    </h3>
                    <div className="space-y-3">
                      {dansLaColonne.map((tache) => <CarteTache key={tache.id} tache={tache} compacte {...proprietesCarte} />)}
                      {dansLaColonne.length === 0 && <p className="px-1 pb-2 text-sm text-encre/40">Rien ici.</p>}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>

      <FenetreConfirmation
        ouverte={aSupprimer !== null}
        titre="Supprimer cette tâche ?"
        texte={aSupprimer && `« ${aSupprimer.titre} » sera retirée de la liste.`}
        libelle="Supprimer"
        enCours={suppressionEnCours}
        onConfirmer={supprimer}
        onAnnuler={() => setASupprimer(null)}
      />
    </section>
  )
}

export default Taches
