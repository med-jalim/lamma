import { BellRing, ListChecks, UserPlus, Vote } from 'lucide-react'
import { accord, pluriel } from '../../utils/pluriel'
import { estActif, estModifiable } from '../../utils/sectionsEvenement'

// Les titres des tâches libres, deux au plus : « Le pain, Les verres », ou « Le pain, Les verres et 3 autres »
function resumerTitres(titres) {
  const premiers = titres.slice(0, 2).join(', ')
  const autres = titres.length - 2
  return autres > 0 ? `${premiers} et ${pluriel(autres, 'autre', 'autres')}` : premiers
}

// Ce que la personne peut faire maintenant, du plus important au moins important
function chosesAFaire({ evenement, apercu, onInviter, onOuvrir }) {
  const estOrganisateur = evenement.role !== 'invite'
  const participe = estOrganisateur || Boolean(evenement.mon_invitation)
  const sansReponse = apercu.invites?.compteurs.sans_reponse ?? 0
  const sondage = apercu.sondages?.sondage
  const libres = apercu.taches.libres
  const choses = []

  if (estOrganisateur && estActif(evenement) && apercu.invites.total === 0) {
    choses.push({ Icone: UserPlus, titre: 'Personne n\'est encore invité', detail: 'Par e-mail, ou tout un groupe en une fois', bouton: 'Inviter', action: onInviter })
  }
  if (estActif(evenement) && sansReponse > 0) {
    choses.push({
      Icone: BellRing, titre: `${pluriel(sansReponse, 'proche', 'proches')} sans réponse`, detail: 'Un petit rappel suffit souvent',
      bouton: 'Relancer', action: () => onOuvrir('invites'),
    })
  }
  if (sondage?.a_voter) {
    choses.push({
      Icone: Vote, titre: sondage.question,
      detail: sondage.nb_votants > 0 ? `${pluriel(sondage.nb_votants, 'personne a', 'personnes ont')} déjà voté` : 'Personne n\'a encore voté',
      bouton: 'Voter', action: () => onOuvrir('sondages'),
    })
  }
  if (participe && estModifiable(evenement) && libres.length > 0) {
    choses.push({
      Icone: ListChecks,
      titre: `${pluriel(libres.length, 'tâche', 'tâches')} ${estOrganisateur ? 'sans responsable' : accord(libres.length, 'libre', 'libres')}`,
      detail: resumerTitres(libres), bouton: estOrganisateur ? 'Répartir' : 'Aider', action: () => onOuvrir('taches'),
    })
  }
  return choses
}

/*
  La bande sombre de l'aperçu : « À faire maintenant » (organisateur) ou « À vous de jouer » (invité).
  Elle disparaît quand il n'y a rien à faire.
*/
function AFaire(props) {
  const choses = chosesAFaire(props)
  if (choses.length === 0) {
    return null
  }

  return (
    <section aria-labelledby="titre-a-faire" className="rounded-3xl bg-encre p-5 text-creme sm:p-6">
      <h2 id="titre-a-faire" className="font-titre text-2xl">{props.evenement.role === 'invite' ? 'À vous de jouer' : 'À faire maintenant'}</h2>
      <ul className="mt-4 space-y-4">
        {choses.map(({ Icone, titre, detail, bouton, action }, rang) => (
          <li key={bouton} className="flex items-center gap-3">
            <Icone size={22} className="shrink-0 text-orange" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 break-words font-medium leading-snug">{titre}</p>
              <p className="line-clamp-2 break-words text-sm text-creme/75">{detail}</p>
            </div>
            {/* Seule la première chose à faire a un bouton plein */}
            <button type="button" onClick={action}
              className={`h-11 shrink-0 cursor-pointer rounded-xl border-2 px-4 font-medium transition active:scale-[0.98]
                ${rang === 0 ? 'border-creme bg-creme text-encre hover:bg-menthe-pale' : 'border-creme/25 hover:border-creme/60'}`}>
              {bouton}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default AFaire
