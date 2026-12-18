import { useState } from 'react'
import { X } from 'lucide-react'
import { extraireEmails } from '../../utils/invitations'

/*
  INV-01 : saisir plusieurs adresses e-mail. Chaque adresse devient une étiquette qu'on peut retirer.
  Une adresse est ajoutée avec Entrée, une virgule ou un espace ; on peut aussi coller toute une liste.

  - emails, onChange : la liste des adresses
  - saisie, onSaisie : le texte en cours de frappe (la page l'ajoute aussi au moment d'envoyer)
  - dejaInvites : les adresses déjà invitées, qu'on n'ajoute pas une deuxième fois
*/
function ChampEmails({ emails, onChange, saisie, onSaisie, dejaInvites, erreur }) {
  const [note, setNote] = useState('') // par exemple « Déjà dans vos invités : sara@exemple.ma »

  // Ajoute les adresses trouvées dans un texte. Renvoie faux s'il n'y en a aucune.
  function ajouter(texte) {
    const trouvees = extraireEmails(texte)
    if (trouvees.length === 0) return false

    const connues = trouvees.filter((email) => dejaInvites.includes(email))
    const nouvelles = trouvees.filter((email) => !dejaInvites.includes(email) && !emails.includes(email))
    setNote(connues.length > 0 ? `Déjà dans vos invités : ${connues.join(', ')}` : '')
    onChange([...emails, ...nouvelles])
    onSaisie('')
    return true
  }

  function ecrire(texte) {
    setNote('')
    const adresseTerminee = /[\s,;]$/.test(texte) // une virgule ou un espace termine l'adresse
    if (!adresseTerminee || !ajouter(texte)) {
      onSaisie(texte)
    }
  }

  function touche(evenement) {
    if (evenement.key === 'Enter' && saisie.trim()) {
      evenement.preventDefault() // Entrée ajoute l'adresse, sans envoyer le formulaire
      if (!ajouter(saisie)) setNote('Cette adresse n\'est pas complète. Exemple : sara@exemple.ma')
    }
    // Retour arrière dans un champ vide : on retire la dernière étiquette
    if (evenement.key === 'Backspace' && !saisie && emails.length > 0) {
      onChange(emails.slice(0, -1))
    }
  }

  function coller(evenement) {
    if (ajouter(saisie + evenement.clipboardData.getData('text'))) {
      evenement.preventDefault()
    }
  }

  return (
    <div>
      <label htmlFor="emails-invites" className="block text-sm font-medium">Adresses e-mail</label>
      <div className={`mt-1.5 flex max-h-48 flex-wrap gap-2 overflow-y-auto rounded-xl border-2 bg-white/60 p-2 transition-colors focus-within:border-orange
        ${erreur ? 'border-grenade' : 'border-encre/10'}`}>
        {emails.map((email) => (
          <span key={email} className="flex max-w-full items-center rounded-lg bg-menthe/15 pl-3 text-sm">
            <span className="truncate">{email}</span>
            <button type="button" onClick={() => onChange(emails.filter((autre) => autre !== email))} aria-label={`Enlever ${email}`}
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-encre/60 hover:text-grenade">
              <X size={15} aria-hidden="true" />
            </button>
          </span>
        ))}
        {/* inputMode="email" : le clavier du téléphone montre le @ ; pas de majuscule automatique */}
        <input id="emails-invites" type="text" inputMode="email" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="done"
          value={saisie} onChange={(e) => ecrire(e.target.value)} onKeyDown={touche} onPaste={coller}
          placeholder={emails.length === 0 ? 'sara@exemple.ma' : 'Ajouter une autre adresse'}
          aria-invalid={erreur ? 'true' : 'false'} aria-describedby="emails-invites-aide"
          className="champ-recherche h-9 min-w-48 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-encre/45" />
      </div>
      <p id="emails-invites-aide" aria-live="polite" className={`mt-1.5 text-sm ${erreur ? 'text-grenade' : 'text-encre/60'}`}>
        {erreur || note || 'Appuyez sur Entrée après chaque adresse, ou collez toute une liste.'}
      </p>
    </div>
  )
}

export default ChampEmails
