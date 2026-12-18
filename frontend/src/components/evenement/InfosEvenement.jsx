import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Flag, Lock, Tag, UserPlus, Users } from 'lucide-react'
import CoOrganisateurs from '../CoOrganisateurs'
import FenetreSignalement from './FenetreSignalement'
import { pluriel } from '../../utils/pluriel'
import { estModifiable } from '../../utils/sectionsEvenement'

// Une ligne de « En bref », avec son icône
function Ligne({ Icone, children }) {
  return (
    <li className="flex items-start gap-3">
      <Icone size={19} className="mt-0.5 shrink-0 text-menthe" aria-hidden="true" />
      <span className="min-w-0 break-words">{children}</span>
    </li>
  )
}

/*
  La section « Infos » : la description complète, les règles de l'événement (places, accompagnants, groupe),
  et l'équipe pour les organisateurs. Un invité peut aussi signaler l'événement (ADM-02).
*/
function InfosEvenement({ evenement }) {
  const [signalement, setSignalement] = useState(false) // fenêtre « Signaler » ouverte ?
  const estOrganisateur = evenement.role !== 'invite'

  return (
    <div className="space-y-4">
      <h2 className="font-titre text-3xl">{estOrganisateur ? 'Infos et équipe' : 'Infos'}</h2>

      <section aria-labelledby="titre-description" className="rounded-3xl bg-creme p-6">
        <h3 id="titre-description" className="font-titre text-2xl">Description</h3>
        {evenement.description
          ? <p className="mt-3 whitespace-pre-line text-pretty break-words leading-relaxed">{evenement.description}</p>
          : <p className="mt-3 text-encre/70">Pas encore de description.</p>}
        {estOrganisateur && estModifiable(evenement) && (
          <Link to={`/evenements/${evenement.id}/modifier`} className="mt-2 inline-block py-1 text-sm font-medium text-menthe hover:underline">
            {evenement.description ? 'Modifier ce texte' : 'Ajouter un mot pour les invités'}
          </Link>
        )}
      </section>

      <section aria-labelledby="titre-en-bref" className="rounded-3xl bg-creme p-6">
        <h3 id="titre-en-bref" className="font-titre text-2xl">En bref</h3>
        <ul className="mt-4 space-y-3">
          <Ligne Icone={Tag}>{evenement.categorie.libelle}</Ligne>
          <Ligne Icone={Users}>
            {pluriel(evenement.places_occupees, 'place confirmée', 'places confirmées')}
            {evenement.capacite ? ` sur ${evenement.capacite}` : ''}
          </Ligne>
          {evenement.max_accompagnants > 0 && (
            <Ligne Icone={UserPlus}>Chaque invité peut venir avec {pluriel(evenement.max_accompagnants, 'personne', 'personnes')}</Ligne>
          )}
          {evenement.groupe && <Ligne Icone={Lock}>Réservé à « {evenement.groupe.nom} »</Ligne>}
        </ul>
      </section>

      {estOrganisateur ? (
        <CoOrganisateurs evenementId={evenement.id} liste={evenement.co_organisateurs} peutGerer={evenement.role === 'organisateur'} />
      ) : (
        <>
          <button type="button" onClick={() => setSignalement(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 py-2 text-sm text-encre/70 hover:text-grenade">
            <Flag size={14} aria-hidden="true" /> Signaler cet événement
          </button>
          <FenetreSignalement ouverte={signalement} evenementId={evenement.id} onFermer={() => setSignalement(false)} />
        </>
      )}
    </div>
  )
}

export default InfosEvenement
