import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { erreursDesChamps, messageGeneral } from '../../api/erreurs'
import Alerte from '../Alerte'
import Bouton from '../Bouton'
import Champ from '../Champ'
import ChoixDateHeure from '../ChoixDateHeure'
import Interrupteur from '../Interrupteur'
import { TYPES_SONDAGE } from '../../utils/sondages'

const MAX_OPTIONS = 10

/*
  SON-01 et SON-02 : le formulaire d'un nouveau sondage (dans une Fenetre).
  - onEnregistrer(donnees) : envoie au serveur ; en cas d'erreur 422, les messages s'affichent sous les champs
*/
function FormulaireSondage({ onEnregistrer, onAnnuler }) {
  const [type, setType] = useState('date')
  const [question, setQuestion] = useState(null) // null : pas encore modifiée, on propose celle du type
  const [options, setOptions] = useState(['', ''])
  const [choixMultiple, setChoixMultiple] = useState(true) // pour une date, on coche souvent plusieurs jours
  const [dateCloture, setDateCloture] = useState('')
  const [erreurs, setErreurs] = useState({})
  const [enCours, setEnCours] = useState(false)

  const texteQuestion = question ?? TYPES_SONDAGE[type].question

  function changerType(nouveau) {
    setType(nouveau)
    setChoixMultiple(nouveau === 'date')
    setErreurs({})
    // Une date et un texte ne s'écrivent pas pareil : on repart de lignes vides
    if ((nouveau === 'date') !== (type === 'date')) {
      setOptions(['', ''])
    }
  }

  function changerOption(rang, valeur) {
    setOptions(options.map((option, i) => (i === rang ? valeur : option)))
    setErreurs({})
  }

  async function envoyer(evenement) {
    evenement.preventDefault()
    const remplies = options.map((option) => option.trim()).filter(Boolean)
    if (remplies.length < 2) {
      setErreurs({ options: 'Proposez au moins 2 options.' })
      return
    }

    setOptions(remplies) // les lignes vides partent : « options.1 » du serveur correspond bien à la 2e ligne
    setErreurs({})
    setEnCours(true)
    try {
      await onEnregistrer({ type, question: texteQuestion, options: remplies, choix_multiple: choixMultiple, date_cloture: dateCloture || null })
    } catch (erreur) {
      setErreurs({ ...erreursDesChamps(erreur), general: messageGeneral(erreur) })
      setEnCours(false)
    }
  }

  return (
    <form onSubmit={envoyer} noValidate className="space-y-5">
      {erreurs.general && <Alerte type="erreur">{erreurs.general}</Alerte>}

      <div role="group" aria-label="Type de sondage" className="grid grid-cols-4 gap-2">
        {Object.entries(TYPES_SONDAGE).map(([cle, { libelle, Icone }]) => (
          <button key={cle} type="button" aria-pressed={type === cle} onClick={() => changerType(cle)}
            className={`flex h-18 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 text-sm font-medium transition-colors
              ${type === cle ? 'border-menthe bg-menthe-pale' : 'border-encre/10 text-encre/70 hover:border-encre/25'}`}>
            <Icone size={20} aria-hidden="true" /> {libelle}
          </button>
        ))}
      </div>

      <Champ label="Votre question" name="question" maxLength={200} value={texteQuestion}
        onChange={(e) => setQuestion(e.target.value)} erreur={erreurs.question} />

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Les options (de 2 à {MAX_OPTIONS})</legend>
        <ul className="space-y-2">
          {options.map((option, rang) => (
            <li key={rang} className="flex items-start gap-1">
              <div className="min-w-0 flex-1">
                {type === 'date' ? (
                  <ChoixDateHeure label={`Option ${rang + 1}`} labelMasque name={`option-${rang}`} sansPasse
                    valeur={option} onChange={(valeur) => changerOption(rang, valeur)} erreur={erreurs[`options.${rang}`]} />
                ) : (
                  <Champ label={<span className="sr-only">Option {rang + 1}</span>} name={`option-${rang}`} maxLength={120}
                    placeholder={rang === 0 ? TYPES_SONDAGE[type].exemple : `Option ${rang + 1}`}
                    value={option} onChange={(e) => changerOption(rang, e.target.value)} erreur={erreurs[`options.${rang}`]} />
                )}
              </div>
              {options.length > 2 && (
                <button type="button" onClick={() => setOptions(options.filter((_, i) => i !== rang))} aria-label={`Retirer l'option ${rang + 1}`}
                  className={`${type === 'date' ? '' : 'mt-1.5'} grid size-12 shrink-0 cursor-pointer place-items-center rounded-xl text-encre/50 hover:bg-encre/5 hover:text-grenade`}>
                  <X size={18} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
        {erreurs.options && <p role="alert" className="apparaitre mt-1.5 text-sm text-grenade">{erreurs.options}</p>}
        {options.length < MAX_OPTIONS && (
          <button type="button" onClick={() => setOptions([...options, ''])}
            className="mt-2 flex h-11 cursor-pointer items-center gap-2 rounded-xl px-2 text-sm font-medium text-menthe hover:bg-menthe/10">
            <Plus size={18} aria-hidden="true" /> Ajouter une option
          </button>
        )}
      </fieldset>

      <Interrupteur actif={choixMultiple} onChange={setChoixMultiple}
        titre="Plusieurs réponses possibles" texte={choixMultiple ? 'Chacun coche tout ce qui lui convient.' : 'Chacun choisit une seule option.'} />

      <ChoixDateHeure label="Fin du vote (facultatif)" name="date_cloture" sansPasse valeur={dateCloture} onChange={setDateCloture} erreur={erreurs.date_cloture} />

      <div className="grid gap-2 sm:grid-cols-2">
        <Bouton type="button" variante="secondaire" onClick={onAnnuler}>Annuler</Bouton>
        <Bouton enCours={enCours}>Lancer le sondage</Bouton>
      </div>
    </form>
  )
}

export default FormulaireSondage
