import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Copy, Repeat } from 'lucide-react'
import api from '../../api/client'
import { messageGeneral } from '../../api/erreurs'
import Fenetre from '../Fenetre'
import Bouton from '../Bouton'
import ChoixNombre from '../ChoixNombre'
import { decalerDate } from '../../utils/dates'

const frequences = [
  { valeur: 'semaine', libelle: 'Chaque semaine' },
  { valeur: 'mois', libelle: 'Chaque mois' },
  { valeur: 'annee', libelle: 'Chaque année' },
]

/*
  EVT-10 : fenêtre « Dupliquer » d'un événement.
  Deux choix : une seule copie, ou répéter l'événement (chaque semaine, mois ou année, de 1 à 12 fois).
  Sous le choix, on montre les dates qui seront créées : pas de surprise après le clic.
*/
function FenetreDuplication({ evenement, ouverte, onFermer }) {
  const navigate = useNavigate()
  const [mode, setMode] = useState('copie')        // 'copie' ou 'repeter'
  const [frequence, setFrequence] = useState('semaine')
  const [nombre, setNombre] = useState(4)
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState('')

  // Répéter n'est possible que si l'événement a une date
  const peutRepeter = Boolean(evenement.date_debut)

  // Les dates qui seront créées, pour l'aperçu
  const dates = Array.from({ length: nombre }, (_, i) => decalerDate(evenement.date_debut, frequence, i + 1))

  async function creer(e) {
    e.preventDefault()
    setEnCours(true)
    setErreur('')
    try {
      const corps = mode === 'copie' ? { frequence: 'aucune' } : { frequence, nombre }
      const reponse = await api.post(`/evenements/${evenement.id}/dupliquer`, corps)
      onFermer()
      // On ouvre la (première) copie ; le message s'affiche en haut de sa page
      navigate(`/evenements/${reponse.data.ids[0]}`, { state: { message: reponse.data.message } })
    } catch (erreurApi) {
      setErreur(messageGeneral(erreurApi))
    } finally {
      setEnCours(false)
    }
  }

  // Le style d'une grande carte de choix (comme un bouton radio)
  const classeChoix = (actif) => `flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 text-left transition-colors
    ${actif ? 'border-orange bg-orange/5' : 'border-encre/10 hover:border-encre/25'}`

  return (
    <Fenetre ouverte={ouverte} titre="Dupliquer l'événement" onFermer={onFermer}>
      <form onSubmit={creer} noValidate>
        <p className="text-sm text-encre/70">
          Les copies sont des brouillons, avec les mêmes informations et les mêmes tâches (remises à faire).
          Les invités ne sont pas copiés.
        </p>

        <div className="mt-4 grid gap-2" role="radiogroup" aria-label="Type de duplication">
          <button type="button" role="radio" aria-checked={mode === 'copie'} onClick={() => setMode('copie')} className={classeChoix(mode === 'copie')}>
            <Copy size={20} className="mt-0.5 shrink-0 text-orange" />
            <span>
              <span className="block font-medium">Une seule copie</span>
              <span className="block text-sm text-encre/60">Aux mêmes dates, à modifier ensuite.</span>
            </span>
          </button>
          <button type="button" role="radio" aria-checked={mode === 'repeter'} disabled={!peutRepeter}
            onClick={() => setMode('repeter')} className={`${classeChoix(mode === 'repeter')} disabled:cursor-not-allowed disabled:opacity-50`}>
            <Repeat size={20} className="mt-0.5 shrink-0 text-orange" />
            <span>
              <span className="block font-medium">Répéter l'événement</span>
              <span className="block text-sm text-encre/60">
                {peutRepeter ? 'Le couscous de chaque vendredi, l\'anniversaire de chaque année…' : 'Choisissez d\'abord une date pour l\'événement.'}
              </span>
            </span>
          </button>
        </div>

        {mode === 'repeter' && (
          <div className="apparaitre mt-5 space-y-4">
            <div className="flex rounded-xl bg-encre/5 p-1" role="group" aria-label="Fréquence">
              {frequences.map((f) => (
                <button key={f.valeur} type="button" onClick={() => setFrequence(f.valeur)} aria-pressed={frequence === f.valeur}
                  className={`flex-1 cursor-pointer rounded-lg px-3 py-2 text-sm font-medium transition-colors
                    ${frequence === f.valeur ? 'bg-creme text-encre shadow-sm' : 'text-encre/60 hover:text-encre'}`}>
                  {f.libelle}
                </button>
              ))}
            </div>

            <ChoixNombre label="Nombre de fois" valeur={nombre} min={1} max={12} onChange={setNombre} />

            {/* Aperçu des dates créées */}
            <div>
              <p className="text-sm font-medium">Dates créées</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {dates.map((date) => (
                  <li key={date.toISOString()} className="rounded-full bg-menthe/10 px-3 py-1 text-sm tabular-nums text-menthe">
                    {date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {erreur && <p className="apparaitre mt-3 text-sm text-grenade">{erreur}</p>}

        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <Bouton type="button" variante="secondaire" onClick={onFermer}>Annuler</Bouton>
          <Bouton enCours={enCours}>
            {mode === 'copie' ? 'Créer la copie' : `Créer ${nombre} brouillon${nombre > 1 ? 's' : ''}`}
          </Bouton>
        </div>
      </form>
    </Fenetre>
  )
}

export default FenetreDuplication
