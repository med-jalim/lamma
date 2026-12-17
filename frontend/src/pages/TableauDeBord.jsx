import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Mail, Plus } from 'lucide-react'
import api from '../api/client'
import { messageGeneral } from '../api/erreurs'
import { useAuth } from '../context/AuthContext'
import MiseEnPageApp from '../components/MiseEnPageApp'
import CarteEvenement from '../components/CarteEvenement'
import Alerte from '../components/Alerte'
import Calendrier from '../components/tableau/Calendrier'
import { SqueletteTableauDeBord } from '../components/Squelettes'
import { dateCourte } from '../utils/dates'
import { accord, pluriel } from '../utils/pluriel'

const classeBoutonPrincipal = 'inline-flex h-12 items-center gap-2 rounded-xl bg-orange px-5 font-medium transition-colors hover:bg-orange-fonce'

/*
  Tableau de bord : la première page après la connexion.
  DSH-01 : prochains événements, invitations en attente, mes tâches
  DSH-03 : mes statistiques
  DSH-02 : le calendrier (composant Calendrier, en bas)
*/
function TableauDeBord() {
  const { utilisateur } = useAuth()
  // L'heure d'ouverture de la page, lue une seule fois (pour la date du jour et les tâches en retard)
  const [maintenant] = useState(() => new Date())
  const [donnees, setDonnees] = useState(null) // { prochains, invitations, taches, statistiques }
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    api.get('/tableau-de-bord').then((reponse) => setDonnees(reponse.data))
  }, [])

  // Cocher une tâche : elle passe « terminée », quitte la liste et le compteur augmente
  async function terminerTache(tache) {
    setErreur('')
    try {
      await api.patch(`/taches/${tache.id}/statut`, { statut: 'terminee' })
      setDonnees((avant) => ({
        ...avant,
        taches: avant.taches.filter((autre) => autre.id !== tache.id),
        statistiques: { ...avant.statistiques, taches_terminees: avant.statistiques.taches_terminees + 1 },
      }))
    } catch (erreurApi) {
      setErreur(messageGeneral(erreurApi))
    }
  }

  if (!donnees) {
    return <MiseEnPageApp><SqueletteTableauDeBord /></MiseEnPageApp>
  }

  const { prochains, invitations, taches, statistiques } = donnees

  // Une phrase qui résume ce qui attend la personne aujourd'hui
  let resume = 'Rien d\'urgent pour l\'instant. Et si vous réunissiez vos proches ?'
  if (invitations.length > 0) {
    resume = `${pluriel(invitations.length, 'invitation attend', 'invitations attendent')} votre réponse.`
  } else if (taches.length > 0) {
    resume = `${pluriel(taches.length, 'tâche est à faire', 'tâches sont à faire')} pour vos prochaines rencontres.`
  }

  const chiffres = [
    { valeur: statistiques.evenements_organises, libelle: accord(statistiques.evenements_organises, 'événement organisé', 'événements organisés') },
    { valeur: statistiques.participations, libelle: accord(statistiques.participations, 'participation', 'participations') },
    { valeur: statistiques.taches_terminees, libelle: accord(statistiques.taches_terminees, 'tâche terminée', 'tâches terminées') },
    { valeur: statistiques.photos_partagees, libelle: accord(statistiques.photos_partagees, 'photo partagée', 'photos partagées') },
  ]

  return (
    <MiseEnPageApp>
      {/* Bonjour + la phrase du jour + le bouton principal */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-menthe">
            {maintenant.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="mt-2 text-balance font-titre text-5xl">Bonjour {utilisateur.prenom}.</h1>
          <p className="mt-2 text-pretty text-encre/70">{resume}</p>
        </div>
        <Link to="/evenements/nouveau" className={classeBoutonPrincipal}>
          <Plus size={20} /> Créer un événement
        </Link>
      </div>

      {/* DSH-03 : mes chiffres */}
      <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {chiffres.map((chiffre) => (
          <div key={chiffre.libelle} className="flex flex-col rounded-3xl bg-creme p-4 sm:p-5">
            <dt className="text-sm text-encre/60">{chiffre.libelle}</dt>
            <dd className="order-first font-titre text-4xl tabular-nums">{chiffre.valeur}</dd>
          </div>
        ))}
      </dl>

      {erreur && <div className="mt-6"><Alerte type="erreur">{erreur}</Alerte></div>}

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {/* DSH-01 : mes prochains événements */}
        {/* min-w-0 : sans lui, une case de grille ne rétrécit pas sous la largeur des titres (débordement sur téléphone) */}
        <section className="min-w-0 lg:col-span-2" aria-labelledby="titre-prochains">
          <div className="flex items-center justify-between gap-3">
            <h2 id="titre-prochains" className="font-titre text-3xl">Prochains rendez-vous</h2>
            <Link to="/evenements" className="inline-flex items-center gap-1 text-sm font-medium text-menthe hover:underline">
              Tout voir <ArrowRight size={16} />
            </Link>
          </div>
          {prochains.length === 0 ? (
            <div className="mt-4 rounded-3xl border-2 border-dashed border-encre/15 p-10 text-center">
              <p className="font-titre text-2xl">Aucun rendez-vous à venir.</p>
              <p className="mt-1 text-encre/60">Un dîner, un anniversaire, une sortie ? Lancez-vous.</p>
              <Link to="/evenements/nouveau" className={`${classeBoutonPrincipal} mt-5`}>
                <Plus size={20} /> Créer un événement
              </Link>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {prochains.map((evenement) => <CarteEvenement key={evenement.id} evenement={evenement} />)}
            </div>
          )}
        </section>

        <div className="min-w-0 space-y-6">
          {/* DSH-01 : les invitations sans réponse */}
          <section aria-labelledby="titre-invitations" className="rounded-3xl bg-encre p-5 text-creme">
            <h2 id="titre-invitations" className="flex items-center gap-2 font-titre text-2xl">
              <Mail size={20} className="text-orange" /> Invitations
            </h2>
            {invitations.length === 0 ? (
              <p className="mt-2 text-sm text-creme/60">Aucune invitation n'attend votre réponse.</p>
            ) : (
              <ul className="mt-3 divide-y divide-creme/10">
                {invitations.map((invitation) => (
                  <li key={invitation.jeton} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{invitation.titre}</p>
                      <p className="truncate text-sm text-creme/60">
                        {invitation.organisateur} · {invitation.date_debut ? dateCourte(invitation.date_debut) : 'Date à définir'}
                      </p>
                    </div>
                    <Link to={`/invitation/${invitation.jeton}`}
                      className="shrink-0 rounded-xl bg-orange px-3 py-2 text-sm font-medium text-encre transition-colors hover:bg-orange-fonce">
                      Répondre
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* DSH-01 : mes tâches ; on peut les cocher directement d'ici */}
          <section aria-labelledby="titre-taches" className="rounded-3xl bg-creme p-5">
            <h2 id="titre-taches" className="font-titre text-2xl">Mes tâches</h2>
            {taches.length === 0 ? (
              <p className="mt-2 text-sm text-encre/60">Aucune tâche pour vous. Tout est prêt !</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {taches.map((tache) => {
                  // Les tâches de cette liste ne sont jamais finies : en retard = échéance passée
                  const enRetard = tache.echeance && new Date(tache.echeance) < maintenant
                  return (
                  <li key={tache.id} className="flex items-start gap-3">
                    <button type="button" onClick={() => terminerTache(tache)} aria-label={`Marquer « ${tache.titre} » comme terminée`}
                      className="group mt-0.5 grid size-6 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-encre/25 transition-colors hover:border-menthe hover:bg-menthe">
                      <Check size={14} className="text-creme opacity-0 group-hover:opacity-100" />
                    </button>
                    <div className="min-w-0">
                      <p className="font-medium">{tache.titre}</p>
                      <p className="truncate text-sm text-encre/60">
                        <Link to={`/evenements/${tache.evenement.id}?onglet=taches`} className="hover:underline">{tache.evenement.titre}</Link>
                        {tache.echeance && (
                          <span className={enRetard ? 'text-grenade' : ''}>
                            {' · '}{enRetard ? 'En retard, ' : ''}{dateCourte(tache.echeance)}
                          </span>
                        )}
                      </p>
                    </div>
                  </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* DSH-02 : le calendrier du mois ou de la semaine */}
      <Calendrier />
    </MiseEnPageApp>
  )
}

export default TableauDeBord
