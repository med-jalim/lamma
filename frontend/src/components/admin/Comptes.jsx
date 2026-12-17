import { useEffect, useState } from 'react'
import { Ban, RotateCcw, Search, ShieldCheck, Trash2 } from 'lucide-react'
import api from '../../api/client'
import { messageGeneral } from '../../api/erreurs'
import { useAuth } from '../../context/AuthContext'
import Alerte from '../Alerte'
import Avatar from '../Avatar'
import FenetreConfirmation from '../FenetreConfirmation'
import { SqueletteListeAdmin } from '../Squelettes'
import { pluriel } from '../../utils/pluriel'

const FILTRES = [
  { cle: '', libelle: 'Tous' },
  { cle: 'actif', libelle: 'Actifs' },
  { cle: 'suspendu', libelle: 'Suspendus' },
]

/*
  ADM-01 : lister, suspendre et supprimer des comptes.
  - La recherche part 300 ms après la dernière lettre tapée (pas une requête par touche).
  - Suspendre et supprimer demandent une confirmation ; réactiver se fait en un clic.
  - Pas d'action sur son propre compte, ni sur un autre administrateur (le serveur le refuse aussi).
*/
function Comptes() {
  const { utilisateur: moi } = useAuth()
  const [recherche, setRecherche] = useState('')
  const [filtre, setFiltre] = useState('')
  const [page, setPage] = useState(1)
  const [resultat, setResultat] = useState(null) // { comptes, page, pages, total }
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState(null)
  const [message, setMessage] = useState(null)
  const [confirmation, setConfirmation] = useState(null) // { action: 'suspendre' | 'supprimer', compte }
  const [enCours, setEnCours] = useState(false)
  const [version, setVersion] = useState(0) // +1 pour recharger la liste après une action

  useEffect(() => {
    const minuterie = setTimeout(() => {
      setChargement(true)
      api.get('/admin/comptes', { params: { recherche, statut: filtre, page } })
        .then((reponse) => { setResultat(reponse.data); setErreur(null) })
        .catch((e) => setErreur(messageGeneral(e)))
        .finally(() => setChargement(false))
    }, 300)
    return () => clearTimeout(minuterie) // une nouvelle lettre annule la recherche précédente
  }, [recherche, filtre, page, version])

  function chercher(texte) {
    setRecherche(texte)
    setPage(1) // une nouvelle recherche repart de la première page
  }

  async function agir(action, compte) {
    setEnCours(true)
    setMessage(null)
    try {
      const reponse = action === 'supprimer'
        ? await api.delete(`/admin/comptes/${compte.id}`)
        : await api.post(`/admin/comptes/${compte.id}/${action}`)
      setMessage(reponse.data.message)
      setVersion((v) => v + 1)
    } catch (e) {
      setErreur(messageGeneral(e))
    }
    setEnCours(false)
    setConfirmation(null)
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Chercher un compte</span>
          <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-encre/40" />
          {/* type="text" (et pas "search") : pas de croix bleue du navigateur, qui ne suit pas le style de Lamma */}
          <input type="text" enterKeyHint="search" value={recherche} onChange={(e) => chercher(e.target.value)} placeholder="Prénom, nom ou e-mail"
            className="champ-recherche h-12 w-full rounded-xl border-2 border-encre/10 bg-creme pl-11 pr-4 outline-none hover:border-encre/25 focus:border-orange" />
        </label>
        <div className="flex gap-1 rounded-xl bg-encre/5 p-1" role="group" aria-label="Filtrer par statut">
          {FILTRES.map(({ cle, libelle }) => (
            <button key={cle} type="button" aria-pressed={filtre === cle} onClick={() => { setFiltre(cle); setPage(1) }}
              className={`h-10 cursor-pointer rounded-lg px-4 text-sm font-medium ${filtre === cle ? 'bg-creme shadow-sm' : 'text-encre/60 hover:text-encre'}`}>
              {libelle}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {message && <Alerte type="succes">{message}</Alerte>}
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
      </div>

      {!resultat && <div className="mt-4"><SqueletteListeAdmin /></div>}

      {resultat && (
        // Pendant un nouveau chargement, l'ancienne liste reste visible mais pâlit
        <div className={`mt-4 transition-opacity ${chargement ? 'opacity-60' : ''}`} aria-busy={chargement}>
          <p className="mb-2 text-sm text-encre/60">{pluriel(resultat.total, 'compte', 'comptes')}</p>

          {resultat.comptes.length === 0 && (
            <p className="rounded-3xl bg-creme p-8 text-center text-encre/60">Aucun compte ne correspond à cette recherche.</p>
          )}

          <ul className="space-y-2">
            {resultat.comptes.map((compte) => {
              const protege = compte.role === 'admin' || compte.id === moi.id
              return (
                <li key={compte.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-creme p-4">
                  <Avatar utilisateur={compte} taille="size-10" />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {compte.prenom} {compte.nom}
                      {compte.role === 'admin' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-menthe/15 px-2 py-0.5 text-xs text-menthe"><ShieldCheck size={12} aria-hidden="true" /> Admin</span>
                      )}
                      {compte.statut === 'suspendu' && (
                        <span className="rounded-full bg-grenade/10 px-2 py-0.5 text-xs text-grenade">Suspendu</span>
                      )}
                    </p>
                    <p className="truncate text-sm text-encre/60">{compte.email}</p>
                    <p className="text-xs text-encre/50">
                      Inscrit le {new Date(compte.inscrit_le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })} · {pluriel(compte.nb_evenements, 'événement organisé', 'événements organisés')}
                    </p>
                  </div>

                  {/* Sur téléphone, les boutons passent sur leur propre ligne : le nom et l'e-mail gardent la place */}
                  {!protege && (
                    <div className="flex w-full justify-end gap-2 sm:w-auto">
                      {compte.statut === 'actif' ? (
                        <button type="button" onClick={() => setConfirmation({ action: 'suspendre', compte })}
                          className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border-2 border-encre/10 px-3 text-sm font-medium hover:border-encre/30">
                          <Ban size={16} aria-hidden="true" /> Suspendre
                        </button>
                      ) : (
                        <button type="button" onClick={() => agir('reactiver', compte)} disabled={enCours}
                          className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border-2 border-encre/10 px-3 text-sm font-medium hover:border-encre/30 disabled:opacity-60">
                          <RotateCcw size={16} aria-hidden="true" /> Réactiver
                        </button>
                      )}
                      <button type="button" onClick={() => setConfirmation({ action: 'supprimer', compte })}
                        aria-label={`Supprimer le compte de ${compte.prenom} ${compte.nom}`}
                        className="grid size-10 cursor-pointer place-items-center rounded-xl text-encre/50 hover:bg-grenade/10 hover:text-grenade">
                        <Trash2 size={17} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>

          {resultat.pages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}
                className="h-10 cursor-pointer rounded-xl px-3 font-medium hover:bg-encre/5 disabled:cursor-default disabled:opacity-40">
                ← Précédents
              </button>
              <span className="text-encre/60">Page {resultat.page} sur {resultat.pages}</span>
              <button type="button" disabled={page === resultat.pages} onClick={() => setPage(page + 1)}
                className="h-10 cursor-pointer rounded-xl px-3 font-medium hover:bg-encre/5 disabled:cursor-default disabled:opacity-40">
                Suivants →
              </button>
            </div>
          )}
        </div>
      )}

      <FenetreConfirmation
        ouverte={confirmation?.action === 'suspendre'}
        titre={`Suspendre ${confirmation?.compte.prenom ?? ''} ?`}
        texte="Cette personne est déconnectée tout de suite et ne peut plus se connecter. Vous pourrez réactiver son compte plus tard."
        libelle="Suspendre" Icone={Ban} enCours={enCours}
        onConfirmer={() => agir('suspendre', confirmation.compte)} onAnnuler={() => setConfirmation(null)} />
      <FenetreConfirmation
        ouverte={confirmation?.action === 'supprimer'}
        titre={`Supprimer le compte de ${confirmation?.compte.prenom ?? ''} ?`}
        texte="Son nom, son e-mail et sa photo sont effacés pour toujours. Ses anciennes réponses restent, sans son nom. On ne peut pas revenir en arrière."
        libelle="Supprimer le compte" enCours={enCours}
        onConfirmer={() => agir('supprimer', confirmation.compte)} onAnnuler={() => setConfirmation(null)} />
    </div>
  )
}

export default Comptes
