import { Link } from 'react-router-dom'
import { CalendarDays, CalendarPlus, ExternalLink, ImagePlus, MapPin, Pencil, Send, UserPlus } from 'lucide-react'
import BadgeStatut from '../BadgeStatut'
import Bouton from '../Bouton'
import IconeCategorie from '../IconeCategorie'
import MaReponse from './MaReponse'
import MenuActions from './MenuActions'
import { horaires, jourLong, tempsRestant } from '../../utils/dates'
import { estActif, estModifiable } from '../../utils/sectionsEvenement'

const classeIcone = 'grid size-12 shrink-0 cursor-pointer place-items-center rounded-xl border-2 border-encre/10 hover:border-encre/30'

// EVT-01 : la photo de l'événement ; sans photo, une bande verte avec l'icône de la catégorie
function Couverture({ evenement, peutAjouter, onAjouter }) {
  const restant = estActif(evenement) ? tempsRestant(evenement.date_debut) : null

  return (
    <div className="relative h-32 overflow-hidden rounded-t-3xl lg:h-44">
      {evenement.couverture ? (
        <img src={evenement.couverture} alt="" width="640" height="352" className="size-full object-cover" />
      ) : (
        <div className="grid size-full place-items-center bg-menthe text-creme/80">
          <IconeCategorie nom={evenement.categorie.icone} taille={44} />
        </div>
      )}
      {/* « Dans 21 jours » ; pour un brouillon ou un événement passé, son statut */}
      <div className="absolute left-3 top-3">
        {restant
          ? <span className="inline-flex rounded-full bg-orange px-3 py-1 text-sm font-medium">{restant}</span>
          : <span className="inline-flex rounded-full bg-creme"><BadgeStatut statut={evenement.statut} /></span>}
      </div>
      {!evenement.couverture && peutAjouter && (
        <button type="button" onClick={onAjouter}
          className="absolute bottom-3 right-3 flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-creme px-3 text-sm font-medium hover:bg-menthe-pale">
          <ImagePlus size={16} aria-hidden="true" /> Ajouter une photo
        </button>
      )}
    </div>
  )
}

// Une ligne « date » ou « lieu », avec son icône
function Ligne({ Icone, children }) {
  return (
    <li className="flex items-start gap-3">
      <Icone size={20} className="mt-0.5 shrink-0 text-orange-fonce" aria-hidden="true" />
      <div className="min-w-0 break-words">{children}</div>
    </li>
  )
}

/*
  La fiche de l'événement : photo, titre, date, lieu, puis les boutons.
  - organisateur : inviter (ou publier), modifier, agenda et le menu « … » (actions)
  - invité : ses trois réponses
  Sur ordinateur, elle reste à gauche de toutes les sections, avec le menu en dessous (children).
*/
function FicheEvenement({ evenement, actions, publication, onPublier, onInviter, onCouverture, onAgenda, onRepondu, children }) {
  const estOrganisateur = evenement.role !== 'invite'
  const modifiable = estModifiable(evenement)

  return (
    <div className="rounded-3xl bg-creme">
      <Couverture evenement={evenement} peutAjouter={estOrganisateur && modifiable} onAjouter={onCouverture} />

      <div className="p-4 sm:p-5">
        <h1 className="text-balance break-words font-titre text-3xl leading-tight">{evenement.titre}</h1>

        <ul className="mt-4 space-y-3">
          <Ligne Icone={CalendarDays}>
            <p className="font-medium first-letter:uppercase">{jourLong(evenement.date_debut)}</p>
            <p className="text-sm text-encre/70">{horaires(evenement.date_debut, evenement.date_fin)}</p>
            {!estOrganisateur && (
              <button type="button" onClick={onAgenda}
                className="inline-flex cursor-pointer items-center gap-1 py-1 text-sm font-medium text-menthe hover:underline">
                <CalendarPlus size={14} aria-hidden="true" /> Ajouter à mon agenda
              </button>
            )}
          </Ligne>
          <Ligne Icone={MapPin}>
            <p className="font-medium">{evenement.lieu_nom ?? 'Lieu à définir'}</p>
            {evenement.lieu_adresse && <p className="text-sm text-encre/70">{evenement.lieu_adresse}</p>}
            {evenement.lien_carte && (
              <a href={evenement.lien_carte} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1 py-1 text-sm font-medium text-menthe hover:underline">
                Voir sur la carte <ExternalLink size={13} aria-hidden="true" />
              </a>
            )}
          </Ligne>
        </ul>

        <div className="mt-4">
          {!estOrganisateur && <MaReponse evenement={evenement} onRepondu={onRepondu} />}

          {estOrganisateur && (
            <div className="flex gap-2">
              {/* Téléphone : l'action la plus utile est ici. Sur ordinateur, elle est en haut de l'aperçu */}
              {evenement.statut === 'brouillon' && (
                <div className="flex-1 lg:hidden">
                  <Bouton type="button" onClick={onPublier} enCours={publication}><Send size={18} aria-hidden="true" /> Publier</Bouton>
                </div>
              )}
              {estActif(evenement) && (
                <div className="flex-1 lg:hidden">
                  <Bouton type="button" onClick={onInviter}><UserPlus size={18} aria-hidden="true" /> Inviter</Bouton>
                </div>
              )}
              {modifiable && (
                <Link to={`/evenements/${evenement.id}/modifier`} aria-label="Modifier l'événement"
                  className={`${classeIcone} lg:flex lg:flex-1 lg:items-center lg:justify-center lg:gap-2 lg:font-medium`}>
                  <Pencil size={18} aria-hidden="true" /> <span className="hidden lg:inline">Modifier</span>
                </Link>
              )}
              {evenement.date_debut && (
                <button type="button" onClick={onAgenda} aria-label="Ajouter à mon agenda" title="Ajouter à mon agenda" className={classeIcone}>
                  <CalendarPlus size={19} aria-hidden="true" />
                </button>
              )}
              <MenuActions actions={actions} />
            </div>
          )}
        </div>
      </div>

      {children}
    </div>
  )
}

export default FicheEvenement
