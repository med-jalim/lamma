import { useRef, useState } from 'react'
import { SendHorizontal } from 'lucide-react'
import { erreursDesChamps, messageGeneral } from '../../api/erreurs'
import Avatar from '../Avatar'

// Enlève les accents et passe en minuscules : « Élodie » et « elo » se retrouvent
function simplifier(texte) {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/*
  COM-01 et COM-03 : la zone où l'on écrit un message.
  En tapant « @ » puis le début d'un prénom, une liste propose les personnes de l'événement :
  flèches haut/bas pour choisir, Entrée pour valider (ou un clic). Le prénom est écrit dans le texte
  et la personne est ajoutée aux « mentions » : elle recevra un e-mail.
  - personnes : [{ id, prenom, nom, photo }] que l'on peut citer
  - onEnvoyer({ contenu, mentions }) : envoie le message (renvoie une promesse)
  - onAnnuler : affiché pour une réponse (bouton « Annuler »)
  Entrée envoie, Maj + Entrée passe à la ligne.
*/
function ZoneMessage({ id, libelle, placeholder, personnes, onEnvoyer, onAnnuler, autoFocus = false }) {
  const zone = useRef(null)
  const [texte, setTexte] = useState('')
  const [mentions, setMentions] = useState([])         // les personnes choisies dans la liste
  const [suggestion, setSuggestion] = useState(null)   // null, ou { debut, requete, choix }
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState(null)

  // Les 5 premières personnes dont le prénom (ou le nom) commence par ce qui est tapé après « @ »
  const proposees = suggestion
    ? personnes.filter((personne) =>
      simplifier(personne.prenom).startsWith(simplifier(suggestion.requete))
      || simplifier(personne.nom).startsWith(simplifier(suggestion.requete))).slice(0, 5)
    : []
  const listeOuverte = proposees.length > 0

  function changer(evenement) {
    const valeur = evenement.target.value
    setTexte(valeur)
    setErreur(null)

    // Le texte juste avant le curseur se termine-t-il par « @ » + quelques lettres ?
    const avantCurseur = valeur.slice(0, evenement.target.selectionStart)
    const trouve = avantCurseur.match(/(^|\s)@([\p{L}-]*)$/u)
    setSuggestion(trouve ? { debut: avantCurseur.length - trouve[2].length - 1, requete: trouve[2], choix: 0 } : null)
  }

  // Remplace « @kar » par « @Karim » et retient Karim dans les mentions
  function choisir(personne) {
    const fin = suggestion.debut + 1 + suggestion.requete.length
    const insere = `@${personne.prenom} `
    setTexte(texte.slice(0, suggestion.debut) + insere + texte.slice(fin))
    setMentions((avant) => (avant.some((p) => p.id === personne.id) ? avant : [...avant, personne]))
    setSuggestion(null)

    // On replace le curseur juste après le prénom inséré (après que React a affiché le nouveau texte)
    const position = suggestion.debut + insere.length
    requestAnimationFrame(() => {
      zone.current.focus()
      zone.current.setSelectionRange(position, position)
    })
  }

  function clavier(evenement) {
    if (listeOuverte) {
      if (evenement.key === 'ArrowDown' || evenement.key === 'ArrowUp') {
        evenement.preventDefault()
        const pas = evenement.key === 'ArrowDown' ? 1 : -1
        setSuggestion({ ...suggestion, choix: (suggestion.choix + pas + proposees.length) % proposees.length })
        return
      }
      if (evenement.key === 'Enter' || evenement.key === 'Tab') {
        evenement.preventDefault()
        choisir(proposees[suggestion.choix])
        return
      }
      if (evenement.key === 'Escape') {
        evenement.preventDefault() // ferme la liste, pas la fenêtre autour
        setSuggestion(null)
        return
      }
    }
    if (evenement.key === 'Enter' && !evenement.shiftKey) {
      evenement.preventDefault()
      envoyer()
    }
  }

  async function envoyer(evenement) {
    evenement?.preventDefault()
    if (texte.trim() === '' || enCours) {
      return
    }
    setEnCours(true)
    try {
      // On garde seulement les personnes dont « @Prénom » est encore dans le texte (on a pu l'effacer)
      const encoreCitees = mentions.filter((personne) => texte.includes(`@${personne.prenom}`))
      await onEnvoyer({ contenu: texte, mentions: encoreCitees.map((personne) => personne.id) })
      setTexte('')
      setMentions([])
    } catch (e) {
      setErreur(erreursDesChamps(e).contenu ?? messageGeneral(e))
    }
    setEnCours(false)
  }

  return (
    <form onSubmit={envoyer} className="relative">
      <label htmlFor={id} className="sr-only">{libelle}</label>
      <div className="flex items-end gap-2 rounded-2xl border-2 border-encre/10 bg-creme p-2 focus-within:border-menthe">
        <textarea ref={zone} id={id} rows={onAnnuler ? 1 : 2} maxLength={2000} value={texte} autoFocus={autoFocus}
          placeholder={placeholder} onChange={changer} onKeyDown={clavier} onBlur={() => setSuggestion(null)}
          role="combobox" aria-autocomplete="list" aria-expanded={listeOuverte} aria-controls={`${id}-personnes`}
          aria-activedescendant={listeOuverte ? `${id}-personne-${proposees[suggestion.choix].id}` : undefined}
          aria-invalid={erreur ? true : undefined} aria-describedby={erreur ? `${id}-erreur` : undefined}
          className="zone-message field-sizing-content max-h-40 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm placeholder:text-encre/40" />
        {onAnnuler && (
          <button type="button" onClick={onAnnuler} className="h-10 cursor-pointer rounded-xl px-3 text-sm text-encre/60 hover:bg-encre/5">Annuler</button>
        )}
        <button type="submit" disabled={enCours || texte.trim() === ''} aria-label="Envoyer"
          className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl bg-orange text-encre transition hover:bg-orange-fonce hover:text-creme active:scale-95 disabled:cursor-not-allowed disabled:opacity-40">
          <SendHorizontal size={18} aria-hidden="true" />
        </button>
      </div>
      {erreur && <p id={`${id}-erreur`} className="mt-1.5 text-sm text-grenade">{erreur}</p>}

      {/* La liste des personnes à citer, sous la zone de texte */}
      {listeOuverte && (
        <ul id={`${id}-personnes`} role="listbox" aria-label="Personnes à citer"
          className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-2xl border border-encre/10 bg-creme p-1 shadow-lg">
          {proposees.map((personne, rang) => (
            // onMouseDown + preventDefault : le clic ne fait pas perdre le focus à la zone de texte
            <li key={personne.id} id={`${id}-personne-${personne.id}`} role="option" aria-selected={rang === suggestion.choix}
              onMouseDown={(e) => { e.preventDefault(); choisir(personne) }}
              className={`flex cursor-pointer items-center gap-2 rounded-xl px-2 py-2 text-sm ${rang === suggestion.choix ? 'bg-menthe-pale' : 'hover:bg-encre/5'}`}>
              <Avatar utilisateur={personne} taille="size-7" />
              <span className="font-medium">{personne.prenom}</span>
              <span className="truncate text-encre/50">{personne.nom}</span>
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}

export default ZoneMessage
