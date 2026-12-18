import { useState } from 'react'
import { Check, ChevronRight } from 'lucide-react'
import Avatar from '../Avatar'
import { ilYa } from '../../utils/dates'
import { texteOption } from '../../utils/sondages'

// La couleur de chaque réponse dans la barre de « Qui vient ? » (les clés sont celles de la base de données)
const REPONSES = [
  { cle: 'confirmee', libelle: 'oui', couleur: 'bg-menthe' },
  { cle: 'peut_etre', libelle: 'peut-être', couleur: 'bg-orange' },
  { cle: 'declinee', libelle: 'non', couleur: 'bg-encre/45' },
  { cle: 'liste_attente', libelle: 'en attente', couleur: 'bg-grenade' },
  { cle: 'sans_reponse', libelle: 'sans réponse', couleur: 'bg-encre/15' },
]

// Le cadre commun : un titre, un lien vers la section complète, et le contenu
function Carte({ titre, lien, onOuvrir, children }) {
  return (
    <section className="min-w-0 rounded-3xl bg-creme p-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-titre text-2xl">{titre}</h2>
        <button type="button" onClick={onOuvrir} aria-label={`${lien} (${titre})`}
          className="-mr-2 flex h-10 cursor-pointer items-center gap-1 rounded-lg px-2 text-sm font-medium text-menthe hover:bg-menthe/10">
          {lien} <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
      {children}
    </section>
  )
}

function Vide({ children }) {
  return <p className="text-pretty text-sm text-encre/70">{children}</p>
}

function QuiVient({ invites: { total, compteurs, viennent } }) {
  if (total === 0) {
    return <Vide>Les réponses de vos proches s'afficheront ici.</Vide>
  }
  const presentes = REPONSES.filter(({ cle }) => compteurs[cle] > 0)
  const autres = compteurs.confirmee - viennent.length // l'API donne au plus six personnes

  return (
    <>
      {viennent.length > 0 && (
        <div className="mb-4 flex -space-x-2">
          {viennent.map((personne) => <Avatar key={personne.id} utilisateur={personne} taille="size-10" className="uppercase ring-3 ring-creme" />)}
          {autres > 0 && <span className="grid size-10 place-items-center rounded-full bg-menthe-pale text-sm font-medium text-menthe ring-3 ring-creme">+{autres}</span>}
        </div>
      )}
      {/* Chaque couleur prend une largeur proportionnelle à son nombre (flexGrow) */}
      <div className="flex h-3 gap-1" aria-hidden="true">
        {presentes.map(({ cle, couleur }) => <span key={cle} className={`rounded-full ${couleur}`} style={{ flexGrow: compteurs[cle] }} />)}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {presentes.map(({ cle, libelle, couleur }) => (
          <li key={cle} className="flex items-center gap-1.5">
            <span className={`size-2.5 rounded-full ${couleur}`} aria-hidden="true" />
            <strong className="font-medium tabular-nums">{compteurs[cle]}</strong> {libelle}
          </li>
        ))}
      </ul>
    </>
  )
}

function SondageEnCours({ sondage }) {
  if (!sondage) {
    return <Vide>Aucun sondage en cours.</Vide>
  }
  return (
    <>
      <p className="mb-3 break-words font-medium">{sondage.question}</p>
      <ul className="space-y-2">
        {sondage.options.slice(0, 3).map((option) => (
          <li key={option.id} className="relative flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-encre/10 px-3.5 py-2.5 text-sm">
            {/* Le fond vert : la part des votants qui ont choisi cette option */}
            <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-menthe/15"
              style={{ width: `${sondage.nb_votants > 0 ? (option.votes / sondage.nb_votants) * 100 : 0}%` }} />
            <span className="relative truncate">{texteOption(sondage.type, option.libelle)}</span>
            <span className="relative font-medium tabular-nums">{option.votes}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

function PremieresTaches({ taches, onPrendre }) {
  const [enCours, setEnCours] = useState(null) // l'id de la tâche qu'on est en train de prendre

  async function prendre(tache) {
    setEnCours(tache.id)
    await onPrendre(tache)
    setEnCours(null)
  }

  if (taches.length === 0) {
    return <Vide>Pas encore de tâche.</Vide>
  }
  return (
    <ul className="divide-y divide-encre/10">
      {taches.map((tache) => (
        <li key={tache.id} className="flex min-h-13 items-center gap-3 py-1.5">
          <span aria-hidden="true" className={`grid size-5 shrink-0 place-items-center rounded-md border-2 ${tache.terminee ? 'border-menthe bg-menthe text-creme' : 'border-encre/30'}`}>
            {tache.terminee && <Check size={14} />}
          </span>
          <span className={`min-w-0 flex-1 truncate ${tache.terminee ? 'text-encre/60 line-through' : ''}`}>
            {tache.titre}{tache.terminee && <span className="sr-only"> (terminée)</span>}
          </span>
          {tache.responsable && (
            <span className="flex items-center gap-2 text-sm text-encre/70">
              <Avatar utilisateur={tache.responsable} taille="size-6" className="text-xs" /> {tache.responsable.prenom}
            </span>
          )}
          {tache.peut_prendre && (
            <button type="button" onClick={() => prendre(tache)} disabled={enCours !== null}
              className="h-10 shrink-0 cursor-pointer rounded-xl bg-orange/15 px-3 text-sm font-medium hover:bg-orange/25 disabled:cursor-wait disabled:opacity-60">
              Je m'en occupe
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}

function DerniersMessages({ messages }) {
  if (messages.length === 0) {
    return <Vide>Pas encore de message. Lancez la conversation !</Vide>
  }
  return (
    <ul className="space-y-4">
      {messages.map((message) => (
        <li key={message.id} className="flex gap-3">
          <Avatar utilisateur={message.auteur} />
          <div className="min-w-0 flex-1">
            <p className="text-sm"><strong className="font-medium">{message.auteur.prenom}</strong> <span className="text-encre/70">{ilYa(message.date)}</span></p>
            <p className="line-clamp-2 break-words">{message.contenu}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

/*
  Ordinateur : un extrait de chaque section, en deux colonnes. Une section interdite vaut null : sa carte n'existe pas.
  - onPrendre(tache) : « Je m'en occupe »
*/
function CartesApercu({ apercu, onOuvrir, onPrendre }) {
  return (
    <div className="hidden grid-cols-2 gap-4 lg:grid [&>*:last-child:nth-child(odd)]:col-span-2">
      {apercu.invites && (
        <Carte titre="Qui vient ?" lien="Tous" onOuvrir={() => onOuvrir('invites')}><QuiVient invites={apercu.invites} /></Carte>
      )}
      {apercu.sondages && (
        <Carte titre="Sondage" lien="Voir" onOuvrir={() => onOuvrir('sondages')}><SondageEnCours sondage={apercu.sondages.sondage} /></Carte>
      )}
      <Carte titre="Tâches" lien="Toutes" onOuvrir={() => onOuvrir('taches')}>
        <PremieresTaches taches={apercu.taches.premieres} onPrendre={onPrendre} />
      </Carte>
      {apercu.echanges && (
        <Carte titre="Messages" lien="Répondre" onOuvrir={() => onOuvrir('echanges')}><DerniersMessages messages={apercu.echanges.derniers} /></Carte>
      )}
    </div>
  )
}

export default CartesApercu
