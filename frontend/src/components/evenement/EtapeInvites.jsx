import { Globe, Lock, Users } from 'lucide-react'
import ChoixGroupe from './ChoixGroupe'
import ChoixNombre from '../ChoixNombre'
import Interrupteur from '../Interrupteur'
import EnTeteEtape from './EnTeteEtape'

// Les trois choix de visibilité (EVT-02)
const visibilites = [
  { valeur: 'prive', Icone: Lock, titre: 'Privé', texte: 'Seuls les invités voient l\'événement.' },
  { valeur: 'groupe', Icone: Users, titre: 'Un groupe', texte: 'Tous ses membres le voient et peuvent venir.' },
  { valeur: 'lien', Icone: Globe, titre: 'Sur lien', texte: 'Toute personne qui a le lien peut le voir.' },
]

// Étape 4 : qui peut voir l'événement, combien de places, les relances
function EtapeInvites({ formulaire, modifier, changer, erreurs, groupes }) {
  const capaciteLimitee = formulaire.capacite !== ''

  return (
    <>
      <EnTeteEtape question="Qui peut venir ?" aide="Vous pourrez changer ces réglages à tout moment." />

      <div className="space-y-6">
        {/* Visibilité : trois grandes cartes à choisir */}
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Visibilité</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {visibilites.map(({ valeur, Icone, titre, texte }) => (
              <label key={valeur}
                className={`cursor-pointer rounded-2xl border-2 p-4 transition has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-orange
                  ${formulaire.visibilite === valeur ? 'border-orange bg-orange/10' : 'border-encre/10 hover:border-encre/30'}`}>
                <input type="radio" name="visibilite" value={valeur} checked={formulaire.visibilite === valeur} onChange={modifier} className="sr-only" />
                <Icone size={20} />
                <p className="mt-2 font-medium">{titre}</p>
                <p className="text-sm text-encre/60">{texte}</p>
              </label>
            ))}
          </div>
        </fieldset>

        {formulaire.visibilite === 'groupe' && (
          <ChoixGroupe groupes={groupes} valeur={formulaire.groupe_id}
            onChange={(id) => changer('groupe_id', id)} erreur={erreurs.groupe_id} />
        )}

        {/* Capacité : vide = sans limite. L'interrupteur met 20 places par défaut. */}
        <div className="space-y-3">
          <Interrupteur
            actif={capaciteLimitee}
            onChange={(actif) => changer('capacite', actif ? 20 : '')}
            titre="Limiter le nombre de places"
            texte={capaciteLimitee ? 'Au-delà, les invités passent sur liste d\'attente.' : 'Pour l\'instant : sans limite.'}
          />
          {capaciteLimitee && (
            <ChoixNombre label="Nombre de places" valeur={formulaire.capacite} min={1} max={10000}
              onChange={(nombre) => changer('capacite', nombre)} erreur={erreurs.capacite} />
          )}
        </div>

        <ChoixNombre label="Accompagnants par invité" valeur={formulaire.max_accompagnants} min={0} max={10}
          onChange={(nombre) => changer('max_accompagnants', nombre)} erreur={erreurs.max_accompagnants} />

        <Interrupteur
          actif={formulaire.relances_actives}
          onChange={(actif) => changer('relances_actives', actif)}
          titre="Relances automatiques"
          texte="Un rappel aux invités sans réponse, 7 jours puis 2 jours avant."
        />
      </div>
    </>
  )
}

export default EtapeInvites
