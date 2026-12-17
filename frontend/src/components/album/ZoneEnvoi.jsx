import { useRef, useState } from 'react'
import { CircleCheck, ImagePlus } from 'lucide-react'
import { messageGeneral } from '../../api/erreurs'
import Alerte from '../Alerte'
import { ACCEPTES, envoyerMedias, verifierFichier } from '../../utils/envoiMedias'

const MAX_FICHIERS = 20

/*
  MED-01 : la zone où l'on dépose ses photos et vidéos (glisser-déposer, ou clic pour choisir).
  Pendant l'envoi, chaque fichier a sa barre de progression.
  - onAjoutes(message) : appelée quand les fichiers sont dans l'album (pour recharger la grille)
*/
function ZoneEnvoi({ evenementId, onAjoutes }) {
  const [survol, setSurvol] = useState(false)  // un fichier est tiré au-dessus de la zone
  const [envois, setEnvois] = useState([])     // [{ nom, progression }] pendant l'envoi
  const [erreur, setErreur] = useState(null)
  const choix = useRef(null)
  const enCours = envois.length > 0

  async function envoyer(liste) {
    const fichiers = [...liste]
    setErreur(null)
    if (fichiers.length === 0 || enCours) {
      return
    }
    if (fichiers.length > MAX_FICHIERS) {
      setErreur(`Pas plus de ${MAX_FICHIERS} fichiers à la fois.`)
      return
    }
    // MED-03 : on prévient tout de suite si un fichier ne va pas
    const probleme = fichiers.map(verifierFichier).find(Boolean)
    if (probleme) {
      setErreur(probleme)
      return
    }

    setEnvois(fichiers.map((fichier) => ({ nom: fichier.name, progression: 0 })))
    try {
      const message = await envoyerMedias(evenementId, fichiers, (rang, progression) => {
        setEnvois((avant) => avant.map((envoi, i) => (i === rang ? { ...envoi, progression } : envoi)))
      })
      await onAjoutes(message)
    } catch (e) {
      // Une erreur de notre serveur (format refusé…) ou le message clair de l'envoi vers R2
      setErreur(e.isAxiosError ? messageGeneral(e) : e.message)
    }
    setEnvois([])
    choix.current.value = '' // permet de choisir à nouveau les mêmes fichiers
  }

  function deposer(evenement) {
    evenement.preventDefault() // sinon le navigateur ouvre le fichier dans l'onglet
    setSurvol(false)
    envoyer(evenement.dataTransfer.files)
  }

  return (
    <div>
      <input ref={choix} id="ajout-medias" type="file" multiple accept={ACCEPTES} className="sr-only"
        onChange={(e) => envoyer(e.target.files)} disabled={enCours} />

      {enCours ? (
        // Pendant l'envoi : une ligne par fichier, avec sa progression
        <div role="status" className="space-y-3 rounded-3xl bg-creme p-5">
          <p className="text-sm font-medium">Envoi en cours… gardez cette page ouverte.</p>
          {envois.map((envoi, rang) => (
            <div key={rang}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate text-encre/70">{envoi.nom}</span>
                {envoi.progression === 100
                  ? <CircleCheck size={16} className="shrink-0 text-menthe" aria-label="Envoyé" />
                  : <span className="shrink-0 tabular-nums text-encre/50">{envoi.progression} %</span>}
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-encre/5">
                <div className="h-1.5 rounded-full bg-orange transition-[width] duration-200" style={{ width: `${envoi.progression}%` }} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <label htmlFor="ajout-medias"
          onDragOver={(e) => { e.preventDefault(); setSurvol(true) }}
          onDragLeave={() => setSurvol(false)}
          onDrop={deposer}
          className={`flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed p-6 text-center transition-colors
            ${survol ? 'border-orange bg-orange/10' : 'border-encre/15 hover:border-encre/30 hover:bg-creme'}`}>
          <span className="grid size-12 place-items-center rounded-full bg-creme text-menthe shadow-sm"><ImagePlus size={22} aria-hidden="true" /></span>
          <span className="font-medium">{survol ? 'Déposez ici' : 'Ajoutez vos photos et vidéos'}</span>
          <span className="text-pretty text-sm text-encre/60">
            {/* Sur téléphone, on ne peut pas glisser un fichier : on touche la zone */}
            <span className="max-sm:hidden">Glissez-les ici ou cliquez pour choisir</span>
            <span className="sm:hidden">Touchez pour choisir dans votre galerie</span>
            {' '}· photos jusqu'à 10 Mo, vidéos jusqu'à 200 Mo
          </span>
        </label>
      )}

      {erreur && <div className="mt-3"><Alerte type="erreur">{erreur}</Alerte></div>}
    </div>
  )
}

export default ZoneEnvoi
