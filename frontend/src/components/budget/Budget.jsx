import { useEffect, useState } from 'react'
import { ArrowRight, Download, HandCoins, Paperclip, Pencil, Plus, Trash2, Undo2, Wallet } from 'lucide-react'
import api from '../../api/client'
import { messageGeneral } from '../../api/erreurs'
import Alerte from '../Alerte'
import Avatar from '../Avatar'
import Fenetre from '../Fenetre'
import FenetreConfirmation from '../FenetreConfirmation'
import { SqueletteBudget } from '../Squelettes'
import FormulaireDepense from './FormulaireDepense'
import FormulaireRemboursement from './FormulaireRemboursement'
import FormulairePrevision from './FormulairePrevision'
import GraphiqueBudget from './GraphiqueBudget'
import IconeDepense from './IconeDepense'
import { argent, jourCourt } from '../../utils/argent'
import { telechargerDepuisApi } from '../../utils/fichiers'
import { pluriel } from '../../utils/pluriel'

// Le style des petits boutons d'action (modifier, supprimer...) : 44 px pour le doigt
const classeIcone = 'grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl text-encre/50 hover:bg-encre/5 hover:text-encre'

/*
  Module Budget partagé (BUD-01 à BUD-06) : l'onglet « Budget » de la page d'un événement.
  Le serveur fait tous les calculs (soldes, qui doit à qui) : après chaque action, on recharge simplement le budget.
  - evenementId : l'événement
  - titre : son titre (pour le nom des fichiers exportés)
*/
function Budget({ evenementId, titre }) {
  const [budget, setBudget] = useState(null)
  const [erreurChargement, setErreurChargement] = useState(null)
  const [fenetre, setFenetre] = useState(null)         // null, 'depense', 'remboursement' ou 'prevision'
  const [depenseEditee, setDepenseEditee] = useState(null)
  const [proposition, setProposition] = useState(null) // un remboursement pré-rempli depuis « Qui rembourse qui »
  const [aSupprimer, setASupprimer] = useState(null)   // { type: 'depense' | 'remboursement', element }
  const [suppressionEnCours, setSuppressionEnCours] = useState(false)
  const [export_, setExport] = useState(null)          // 'csv' ou 'pdf' pendant le téléchargement
  const [message, setMessage] = useState(null)         // { type, texte }

  function charger() {
    return api.get(`/evenements/${evenementId}/budget`).then((reponse) => setBudget(reponse.data))
  }

  useEffect(() => {
    api.get(`/evenements/${evenementId}/budget`)
      .then((reponse) => setBudget(reponse.data))
      .catch((erreur) => setErreurChargement(messageGeneral(erreur)))
  }, [evenementId])

  function fermer() {
    setFenetre(null)
    setDepenseEditee(null)
    setProposition(null)
  }

  // Après une action réussie : on ferme la fenêtre, on recharge les chiffres et on affiche le message du serveur
  async function apres(reponse) {
    await charger()
    fermer()
    setMessage({ type: 'succes', texte: reponse.data.message })
  }

  // Les erreurs 422 remontent jusqu'au formulaire, qui les affiche sous les champs (pas de try ici)
  async function enregistrerDepense(donnees) {
    if (depenseEditee) {
      donnees.append('_method', 'PUT') // un fichier ne s'envoie qu'en POST : Laravel lit « _method » et traite un PUT
      await apres(await api.post(`/depenses/${depenseEditee.id}`, donnees))
    } else {
      await apres(await api.post(`/evenements/${evenementId}/depenses`, donnees))
    }
  }

  async function enregistrerRemboursement(champs) {
    await apres(await api.post(`/evenements/${evenementId}/remboursements`, champs))
  }

  async function enregistrerPrevision(champs) {
    await apres(await api.put(`/evenements/${evenementId}/budget`, champs))
  }

  async function supprimer() {
    setSuppressionEnCours(true)
    const adresse = aSupprimer.type === 'depense' ? `/depenses/${aSupprimer.element.id}` : `/remboursements/${aSupprimer.element.id}`
    try {
      const reponse = await api.delete(adresse)
      await charger()
      setMessage({ type: 'succes', texte: reponse.data.message })
    } catch (erreur) {
      setMessage({ type: 'erreur', texte: messageGeneral(erreur) })
    }
    setSuppressionEnCours(false)
    setASupprimer(null)
  }

  // BUD-06 : télécharger le bilan
  async function exporter(format) {
    setExport(format)
    try {
      const nom = `budget-${titre.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.${format}`
      await telechargerDepuisApi(`/evenements/${evenementId}/budget/export?format=${format}`, nom)
    } catch {
      setMessage({ type: 'erreur', texte: 'Le téléchargement n\'a pas abouti. Réessayez dans un instant.' })
    }
    setExport(null)
  }

  if (erreurChargement) {
    return <div className="mt-8"><Alerte type="erreur">{erreurChargement}</Alerte></div>
  }
  if (!budget) {
    return <SqueletteBudget />
  }

  const { devise, moi, modifiable } = budget
  // Une personne du budget : un participant, ou quelqu'un qui n'y est plus mais apparaît dans une dépense
  const personne = (id) => budget.participants.find((p) => p.id === id) ?? { id, prenom: budget.noms[id] ?? '?', nom: '', photo: null }
  const prenom = (id) => (id === moi ? 'Vous' : personne(id).prenom)
  // « Vous remboursez Sara », « Karim vous rembourse » ou « Karim rembourse Sara »
  const phraseReglement = ({ de, a }) => {
    if (de === moi) return `Vous remboursez ${personne(a).prenom}`
    if (a === moi) return `${personne(de).prenom} vous rembourse`
    return `${personne(de).prenom} rembourse ${personne(a).prenom}`
  }
  const monSolde = budget.soldes.find((ligne) => ligne.utilisateur_id === moi)?.solde ?? 0

  return (
    <div className="mt-8 space-y-6">
      {/* L'en-tête : le titre, l'ajout d'une dépense et les exports */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-titre text-2xl">Budget partagé</h2>
          <p className="mt-1 text-sm text-encre/60">
            {budget.depenses.length > 0
              ? `${pluriel(budget.depenses.length, 'dépense', 'dépenses')} · partagées à parts égales`
              : 'Notez les achats : Lamma calcule qui doit combien à qui.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {budget.depenses.length > 0 && ['csv', 'pdf'].map((format) => (
            <button key={format} type="button" onClick={() => exporter(format)} disabled={export_ !== null}
              className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-encre/10 bg-creme px-4 text-sm font-medium hover:border-encre/30 disabled:cursor-wait disabled:opacity-60">
              <Download size={16} aria-hidden="true" /> {format.toUpperCase()}
            </button>
          ))}
          {modifiable && (
            <button type="button" onClick={() => setFenetre('depense')}
              className="flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-orange px-4 text-sm font-medium transition hover:bg-orange-fonce active:scale-[0.98]">
              <Plus size={18} aria-hidden="true" /> Ajouter une dépense
            </button>
          )}
        </div>
      </div>

      {message && <Alerte type={message.type}>{message.texte}</Alerte>}

      {/* Les trois chiffres clés */}
      <dl className="grid gap-3 sm:grid-cols-3">
        <div className="min-w-0 rounded-3xl bg-creme p-5">
          <dt className="text-sm text-encre/60">Dépensé</dt>
          <dd className="mt-1 font-titre text-3xl tabular-nums">{argent(budget.total, devise)}</dd>
        </div>
        <div className="min-w-0 rounded-3xl bg-creme p-5">
          <dt className="flex items-center justify-between gap-2 text-sm text-encre/60">
            Budget prévu
            {budget.est_organisateur && modifiable && (
              <button type="button" onClick={() => setFenetre('prevision')} className="cursor-pointer font-medium text-menthe hover:underline">
                {budget.budget_prevu === null ? 'Fixer' : 'Modifier'}
              </button>
            )}
          </dt>
          <dd className="mt-1 font-titre text-3xl tabular-nums">
            {budget.budget_prevu === null ? <span className="text-encre/30">—</span> : argent(budget.budget_prevu, devise)}
          </dd>
        </div>
        <div className={`min-w-0 rounded-3xl border-2 p-5 ${monSolde < 0 ? 'border-orange/30 bg-orange/10' : 'border-menthe/20 bg-menthe-pale'}`}>
          <dt className="text-sm text-encre/60">Votre solde</dt>
          <dd className="mt-1 font-titre text-3xl tabular-nums">{argent(Math.abs(monSolde), devise)}</dd>
          <dd className="text-sm text-encre/70">
            {monSolde > 0 ? 'On vous doit cette somme' : monSolde < 0 ? 'Vous devez cette somme' : 'Vous êtes à jour'}
          </dd>
        </div>
      </dl>

      {budget.depenses.length === 0 ? (
        // État vide : une seule action claire
        <div className="rounded-3xl border-2 border-dashed border-encre/10 p-8 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-menthe-pale text-menthe"><Wallet size={26} aria-hidden="true" /></span>
          <p className="mt-4 font-titre text-xl">Aucune dépense pour l'instant</p>
          <p className="mx-auto mt-2 max-w-sm text-pretty text-sm text-encre/60">
            Courses, boissons, location… Chacun note ce qu'il a payé, et le partage se calcule tout seul.
          </p>
          {modifiable && (
            <button type="button" onClick={() => setFenetre('depense')}
              className="mx-auto mt-5 flex h-12 cursor-pointer items-center gap-2 rounded-xl bg-orange px-5 font-medium transition hover:bg-orange-fonce active:scale-[0.98]">
              <Plus size={18} aria-hidden="true" /> Ajouter la première dépense
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          <div className="min-w-0 space-y-6">
            {/* BUD-03 : qui rembourse qui */}
            <section aria-labelledby="titre-reglements" className="rounded-3xl bg-creme p-5 sm:p-6">
              <h3 id="titre-reglements" className="font-titre text-lg">Qui rembourse qui</h3>
              {budget.reglements.length === 0 ? (
                <p className="mt-3 flex items-center gap-2 text-sm text-menthe"><HandCoins size={18} aria-hidden="true" /> Tout le monde est à jour.</p>
              ) : (
                <ul className="mt-3 divide-y divide-encre/10">
                  {budget.reglements.map((reglement) => {
                    const peutRegler = modifiable && (budget.est_organisateur || [reglement.de, reglement.a].includes(moi))
                    return (
                      <li key={`${reglement.de}-${reglement.a}`} className="flex flex-wrap items-center gap-3 py-3">
                        <div className="flex min-w-0 items-center gap-2 max-sm:w-full sm:flex-1">
                          <Avatar utilisateur={personne(reglement.de)} taille="size-9" />
                          <ArrowRight size={16} className="shrink-0 text-encre/40" aria-hidden="true" />
                          <Avatar utilisateur={personne(reglement.a)} taille="size-9" />
                          <p className="min-w-0 text-sm">{phraseReglement(reglement)}</p>
                        </div>
                        <div className="flex items-center gap-3 max-sm:w-full max-sm:justify-between max-sm:pl-[5.5rem]">
                        <span className="font-titre text-lg tabular-nums">{argent(reglement.montant, devise)}</span>
                        {peutRegler && (
                          <button type="button"
                            onClick={() => { setProposition({ payeur_id: reglement.de, beneficiaire_id: reglement.a, montant: reglement.montant }); setFenetre('remboursement') }}
                            className="h-10 cursor-pointer rounded-xl border-2 border-menthe/30 px-3 text-sm font-medium text-menthe hover:bg-menthe-pale">
                            C'est réglé
                          </button>
                        )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>

            {/* BUD-02 : toutes les dépenses */}
            <section aria-labelledby="titre-depenses">
              <h3 id="titre-depenses" className="font-titre text-lg">Dépenses</h3>
              <ul className="mt-3 space-y-2">
                {budget.depenses.map((depense) => (
                  <li key={depense.id} className="flex flex-wrap items-center gap-x-3 rounded-2xl bg-creme p-3 pl-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-menthe-pale text-menthe">
                      <IconeDepense nom={depense.categorie.icone} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{depense.libelle}</p>
                      <p className="truncate text-sm text-encre/60">
                        {prenom(depense.payeur_id) === 'Vous' ? 'Payé par vous' : `Payé par ${prenom(depense.payeur_id)}`} · {jourCourt(depense.date_depense)} · {pluriel(depense.concernes.length, 'personne', 'personnes')}
                      </p>
                    </div>
                    <span className="font-medium tabular-nums">{argent(depense.montant, devise)}</span>
                    <div className="flex max-sm:mt-1 max-sm:w-full max-sm:justify-end max-sm:border-t max-sm:border-encre/5">
                      {depense.justificatif && (
                        <a href={depense.justificatif} target="_blank" rel="noopener noreferrer" aria-label={`Voir le ticket de « ${depense.libelle} »`} className={classeIcone}>
                          <Paperclip size={16} />
                        </a>
                      )}
                      {depense.peut_modifier && modifiable && (
                        <>
                          <button type="button" aria-label={`Modifier « ${depense.libelle} »`} className={classeIcone}
                            onClick={() => { setDepenseEditee(depense); setFenetre('depense') }}>
                            <Pencil size={16} />
                          </button>
                          <button type="button" aria-label={`Supprimer « ${depense.libelle} »`} className={classeIcone}
                            onClick={() => setASupprimer({ type: 'depense', element: depense })}>
                            <Trash2 size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* BUD-04 : les remboursements déjà faits */}
            {budget.remboursements.length > 0 && (
              <section aria-labelledby="titre-remboursements">
                <h3 id="titre-remboursements" className="font-titre text-lg">Remboursements faits</h3>
                <ul className="mt-3 space-y-2">
                  {budget.remboursements.map((remboursement) => (
                    <li key={remboursement.id} className="flex items-center gap-3 rounded-2xl bg-creme p-3 pl-4">
                      <HandCoins size={18} className="shrink-0 text-menthe" aria-hidden="true" />
                      <p className="min-w-0 flex-1 text-sm">
                        <span className="font-medium">{prenom(remboursement.payeur_id)}</span> → <span className="font-medium">{prenom(remboursement.beneficiaire_id)}</span>
                        <span className="text-encre/60"> · {jourCourt(remboursement.date_remboursement)}</span>
                      </p>
                      <span className="font-medium tabular-nums">{argent(remboursement.montant, devise)}</span>
                      {remboursement.peut_supprimer && modifiable && (
                        <button type="button" aria-label="Annuler ce remboursement" className={classeIcone}
                          onClick={() => setASupprimer({ type: 'remboursement', element: remboursement })}>
                          <Undo2 size={16} />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {modifiable && (
              <button type="button" onClick={() => setFenetre('remboursement')}
                className="flex cursor-pointer items-center gap-2 text-sm font-medium text-menthe hover:underline">
                <HandCoins size={16} aria-hidden="true" /> Noter un autre remboursement
              </button>
            )}
          </div>

          <div className="min-w-0 space-y-6">
            {/* BUD-05 : le graphique */}
            <GraphiqueBudget budget={budget} />

            {/* Le solde de chacun */}
            <section aria-labelledby="titre-soldes" className="rounded-3xl bg-creme p-5 sm:p-6">
              <h3 id="titre-soldes" className="font-titre text-lg">Soldes</h3>
              <ul className="mt-3 space-y-3">
                {budget.soldes.map((ligne) => (
                  <li key={ligne.utilisateur_id} className="flex items-center gap-3">
                    <Avatar utilisateur={personne(ligne.utilisateur_id)} taille="size-9" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{ligne.utilisateur_id === moi ? 'Vous' : budget.noms[ligne.utilisateur_id]}</p>
                      <p className="text-xs text-encre/55 tabular-nums">A payé {argent(ligne.paye, devise)} · sa part {argent(ligne.part, devise)}</p>
                    </div>
                    <span className={`text-sm font-medium tabular-nums ${ligne.solde > 0 ? 'text-menthe' : ligne.solde < 0 ? 'text-grenade' : 'text-encre/50'}`}>
                      {ligne.solde > 0 ? '+' : ''}{argent(ligne.solde, devise)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}

      {/* Les fenêtres : une seule ouverte à la fois. La « key » remet le formulaire à zéro à chaque ouverture. */}
      <Fenetre ouverte={fenetre === 'depense'} titre={depenseEditee ? 'Modifier la dépense' : 'Nouvelle dépense'} onFermer={fermer}>
        {fenetre === 'depense' && (
          <FormulaireDepense key={depenseEditee?.id ?? 'nouvelle'} depense={depenseEditee} budget={budget}
            onEnregistrer={enregistrerDepense} onAnnuler={fermer} />
        )}
      </Fenetre>
      <Fenetre ouverte={fenetre === 'remboursement'} titre="Noter un remboursement" onFermer={fermer}>
        {fenetre === 'remboursement' && (
          <FormulaireRemboursement proposition={proposition} budget={budget} onEnregistrer={enregistrerRemboursement} onAnnuler={fermer} />
        )}
      </Fenetre>
      <Fenetre ouverte={fenetre === 'prevision'} titre="Budget prévu" onFermer={fermer}>
        {fenetre === 'prevision' && <FormulairePrevision budget={budget} onEnregistrer={enregistrerPrevision} onAnnuler={fermer} />}
      </Fenetre>

      <FenetreConfirmation
        ouverte={aSupprimer !== null}
        titre={aSupprimer?.type === 'depense' ? 'Supprimer cette dépense ?' : 'Annuler ce remboursement ?'}
        texte={aSupprimer && (aSupprimer.type === 'depense'
          ? `« ${aSupprimer.element.libelle} » (${argent(aSupprimer.element.montant, devise)}) sera retirée et les soldes recalculés.`
          : `Le remboursement de ${argent(aSupprimer.element.montant, devise)} sera retiré et les soldes recalculés.`)}
        libelle={aSupprimer?.type === 'depense' ? 'Supprimer' : 'Annuler le remboursement'}
        Icone={Trash2}
        enCours={suppressionEnCours}
        onConfirmer={supprimer}
        onAnnuler={() => setASupprimer(null)}
      />
    </div>
  )
}

export default Budget
