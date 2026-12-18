import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import ChoixHeure from './ChoixHeure'
import { dateCourte } from '../utils/dates'

/*
  Choix d'une date et d'une heure (remplace le <input type="datetime-local"> du navigateur).
  - valeur : « 2027-01-15T20:00 » ou '' (même format que l'API)
  - onChange(nouvelleValeur)
  - min : « 2026-12-14 » ; les jours avant sont grisés
  - sansPasse : si vrai, les jours déjà passés sont grisés aussi
  - heureParDefaut : l'heure proposée tant qu'on n'en a pas choisi
  - aDroite : la fenêtre s'aligne sur le bord droit du champ (pour un champ placé à droite)
  - labelMasque : le label est lu par les lecteurs d'écran mais pas affiché
  - sansHeure : on choisit seulement un jour ; la valeur est alors « 2027-01-15 » (ex. la date d'une dépense)

  Clavier : flèches pour changer de jour, Entrée pour choisir, Échap pour fermer.
*/

const nomsJours = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.']

// « 2027-01-15 » à partir d'une année, d'un mois (0 = janvier) et d'un jour
function texteJour(annee, mois, jour) {
  return `${annee}-${String(mois + 1).padStart(2, '0')}-${String(jour).padStart(2, '0')}`
}

// Le calendrier vient de s'ouvrir : si le bas dépasse (dans une Fenetre par exemple), on défile juste assez pour le voir
function montrerEnEntier(calendrier) {
  calendrier?.scrollIntoView({ block: 'nearest' })
}

function ChoixDateHeure({ label, name, valeur, onChange, erreur, min = '', sansPasse = false, heureParDefaut = '19:00', aDroite = false, labelMasque = false, sansHeure = false }) {
  // La date du jour, calculée une seule fois à l'affichage du composant
  const [aujourdhui] = useState(() => {
    const maintenant = new Date()
    return texteJour(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate())
  })
  // Le premier jour qu'on peut choisir (les textes « AAAA-MM-JJ » se comparent comme des dates)
  const premierJour = sansPasse && aujourdhui > min ? aujourdhui : min

  // La valeur est coupée en deux : le jour et l'heure
  const [jour, heureValeur] = valeur ? valeur.split('T') : ['', '']

  const [ouvert, setOuvert] = useState(false)
  const [heure, setHeure] = useState(heureValeur || heureParDefaut)
  const [mois, setMois] = useState({ annee: 0, mois: 0 }) // le mois affiché dans le calendrier
  const conteneur = useRef(null)
  const grille = useRef(null)

  // Fermer quand on clique ailleurs sur la page
  useEffect(() => {
    function clicAilleurs(evenement) {
      if (!conteneur.current.contains(evenement.target)) {
        setOuvert(false)
      }
    }
    document.addEventListener('mousedown', clicAilleurs)
    return () => document.removeEventListener('mousedown', clicAilleurs)
  }, [])

  // À l'ouverture : on affiche le mois du jour choisi (sinon le mois du minimum, sinon le mois actuel)
  function ouvrir() {
    const [annee, numeroMois] = (jour || premierJour || aujourdhui).split('-').map(Number)
    setMois({ annee, mois: numeroMois - 1 })
    setHeure(heureValeur || heureParDefaut)
    setOuvert(true)
  }

  function fermer() {
    setOuvert(false)
    conteneur.current.querySelector('button').focus() // le focus revient sur le champ
  }

  function changerMois(decalage) {
    const date = new Date(mois.annee, mois.mois + decalage, 1)
    setMois({ annee: date.getFullYear(), mois: date.getMonth() })
  }

  function choisirJour(nouveauJour) {
    if (sansHeure) {
      onChange(nouveauJour)
      fermer() // un seul choix à faire : la fenêtre se ferme tout de suite
      return
    }
    onChange(`${nouveauJour}T${heure}`)
  }

  // Le texte affiché dans le champ, ex. « jeu. 17 décembre 2026 » ou « 17 déc. à 20:00 »
  function texteAffiche() {
    if (!sansHeure) {
      return dateCourte(valeur)
    }
    const [annee, numeroMois, numeroJour] = valeur.split('-').map(Number)
    return new Date(annee, numeroMois - 1, numeroJour).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })
  }

  function choisirHeure(nouvelleHeure) {
    setHeure(nouvelleHeure)
    if (jour) {
      onChange(`${jour}T${nouvelleHeure}`)
    }
  }

  // Flèches dans le calendrier : ±1 jour à gauche / droite, ±7 jours en haut / bas
  function clavierGrille(evenement) {
    const deplacements = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    const deplacement = deplacements[evenement.key]
    const actuel = Number(document.activeElement.dataset.jour)
    if (!deplacement || !actuel) {
      return
    }
    evenement.preventDefault()
    grille.current.querySelector(`[data-jour="${actuel + deplacement}"]`)?.focus()
  }

  // Les cases du mois : des cases vides avant le 1er (la semaine commence le lundi), puis les jours
  const decalage = (new Date(mois.annee, mois.mois, 1).getDay() + 6) % 7
  const nombreDeJours = new Date(mois.annee, mois.mois + 1, 0).getDate()
  const cases = [...Array(decalage).fill(null), ...Array.from({ length: nombreDeJours }, (_, i) => i + 1)]
  const titreMois = new Date(mois.annee, mois.mois, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })

  return (
    <div ref={conteneur} className="relative">
      <p id={`${name}-label`} className={labelMasque ? 'sr-only' : 'mb-1.5 text-sm font-medium'}>{label}</p>

      {/* Le champ : affiche la date en toutes lettres */}
      <button
        type="button"
        name={name}
        onClick={() => (ouvert ? setOuvert(false) : ouvrir())}
        aria-haspopup="dialog"
        aria-expanded={ouvert}
        aria-labelledby={`${name}-label ${name}-valeur`}
        aria-invalid={erreur ? 'true' : 'false'}
        aria-describedby={erreur ? `${name}-erreur` : undefined}
        className={`flex h-12 w-full cursor-pointer items-center gap-3 rounded-xl border-2 bg-creme px-4 text-left transition-colors
          ${erreur ? 'border-grenade' : ouvert ? 'border-orange' : 'border-encre/10 hover:border-encre/25'}`}
      >
        <CalendarDays size={18} className="shrink-0 text-encre/50" />
        <span id={`${name}-valeur`} className={`truncate ${valeur ? '' : 'text-encre/35'}`}>
          {valeur ? texteAffiche() : 'Choisir une date'}
        </span>
      </button>

      {erreur && <p id={`${name}-erreur`} className="apparaitre mt-1.5 text-sm text-grenade">{erreur}</p>}

      {/* La fenêtre, comme celle du navigateur : le calendrier à gauche, l'heure à droite.
          Ordinateur : elle flotte sous le champ.
          Téléphone : elle monte du bas de l'écran, avec un fond sombre derrière (on touche le fond pour fermer). */}
      {ouvert && (
        <>
          <div onClick={fermer} className="fixed inset-0 z-40 bg-encre/30 sm:hidden" />

          <div
            ref={montrerEnEntier}
            role="dialog"
            aria-label={`${label} : choisir une date`}
            onKeyDown={(evenement) => evenement.key === 'Escape' && fermer()}
            className={`menu-ouvert fixed inset-x-0 bottom-0 z-50 rounded-t-3xl bg-creme p-3 pb-6 shadow-2xl
              sm:absolute sm:inset-x-auto sm:bottom-auto sm:mt-2 sm:w-max sm:rounded-2xl sm:border sm:border-encre/10 sm:p-4 sm:shadow-md sm:shadow-encre/5
              ${aDroite ? 'sm:right-0' : 'sm:left-0'}`}
          >
            <div className="flex justify-center gap-3">
              {/* Le calendrier */}
              <div>
                <div className="flex items-center justify-between">
                  <button type="button" onClick={() => changerMois(-1)} aria-label="Mois précédent"
                    className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg hover:bg-encre/5">
                    <ChevronLeft size={18} />
                  </button>
                  <p aria-live="polite" className="text-sm font-medium capitalize">{titreMois}</p>
                  <button type="button" onClick={() => changerMois(1)} aria-label="Mois suivant"
                    className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg hover:bg-encre/5">
                    <ChevronRight size={18} />
                  </button>
                </div>

                <div className="mt-2 grid grid-cols-7 gap-0.5 text-center text-xs text-encre/50">
                  {nomsJours.map((nom) => <span key={nom} className="py-1">{nom}</span>)}
                </div>
                <div ref={grille} onKeyDown={clavierGrille} className="grid grid-cols-7 gap-0.5">
                  {cases.map((numero, index) => {
                    if (!numero) {
                      return <span key={`vide-${index}`} />
                    }
                    const texte = texteJour(mois.annee, mois.mois, numero)
                    const choisi = texte === jour
                    const interdit = premierJour && texte < premierJour
                    return (
                      <button
                        key={texte}
                        type="button"
                        data-jour={numero}
                        onClick={() => choisirJour(texte)}
                        disabled={interdit}
                        aria-pressed={choisi}
                        aria-label={new Date(mois.annee, mois.mois, numero).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                        className={`h-9 w-8 cursor-pointer rounded-lg text-sm tabular-nums transition-colors disabled:cursor-not-allowed disabled:text-encre/20 sm:w-9
                          ${choisi ? 'bg-encre font-medium text-creme' : 'enabled:hover:bg-menthe-pale'}
                          ${texte === aujourdhui && !choisi ? 'font-medium text-orange' : ''}`}
                      >
                        {numero}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* L'heure : deux colonnes (heures, minutes) */}
              {!sansHeure && <ChoixHeure heure={heure} onChange={choisirHeure} />}
            </div>

            <div className="mt-3 flex items-center justify-between gap-3 border-t border-encre/10 pt-3">
              {valeur ? (
                <button type="button" onClick={() => onChange('')}
                  className="cursor-pointer text-sm text-encre/60 underline-offset-4 hover:underline">
                  Effacer
                </button>
              ) : <span />}
              <button type="button" onClick={fermer}
                className="h-10 cursor-pointer rounded-xl bg-encre px-6 text-sm font-medium text-creme transition hover:bg-encre/90">
                OK
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default ChoixDateHeure
