import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { animate } from 'animejs'
import api from '../api/client'
import { erreursDesChamps, messageGeneral } from '../api/erreurs'
import MiseEnPageApp from '../components/MiseEnPageApp'
import Bouton from '../components/Bouton'
import Alerte from '../components/Alerte'
import Progression from '../components/evenement/Progression'
import EtapeEssentiel from '../components/evenement/EtapeEssentiel'
import EtapeQuand from '../components/evenement/EtapeQuand'
import EtapeOu from '../components/evenement/EtapeOu'
import EtapeInvites from '../components/evenement/EtapeInvites'
import EtapeRecapitulatif from '../components/evenement/EtapeRecapitulatif'
import { mouvementReduit } from '../utils/mouvement'
import { ajouterHeures } from '../utils/dates'
import { SqueletteFormulaire } from '../components/Squelettes'

// Valeurs de départ d'un nouvel événement (les noms correspondent aux champs de l'API)
const formulaireVide = {
  titre: '', categorie_id: '', description: '',
  date_debut: '', date_fin: '',
  lieu_nom: '', lieu_adresse: '', lien_carte: '',
  capacite: '', max_accompagnants: 0, visibilite: 'prive', groupe_id: '', relances_actives: true,
}

// Les étapes de l'assistant : leur titre, leur écran, et les champs qu'elles contiennent
const etapes = [
  { titre: "L'essentiel", Ecran: EtapeEssentiel, champs: ['titre', 'categorie_id', 'description'] },
  { titre: 'Quand', Ecran: EtapeQuand, champs: ['date_debut', 'date_fin'] },
  { titre: 'Où', Ecran: EtapeOu, champs: ['lieu_nom', 'lieu_adresse', 'lien_carte'] },
  { titre: 'Invités', Ecran: EtapeInvites, champs: ['capacite', 'max_accompagnants', 'visibilite', 'groupe_id', 'relances_actives'] },
  { titre: 'Récapitulatif', Ecran: EtapeRecapitulatif, champs: [] },
]

// Vérifications faites avant de passer à l'étape suivante (l'API vérifie aussi tout à la fin)
// creation : vrai pour un nouvel événement (en modification, un événement en cours a déjà commencé)
function verifierEtape(numero, formulaire, creation) {
  const erreurs = {}
  if (numero === 0) {
    if (!formulaire.titre.trim()) erreurs.titre = 'Donnez un titre à votre événement.'
    if (!formulaire.categorie_id) erreurs.categorie_id = 'Choisissez une catégorie.'
  }
  if (numero === 1) {
    const maintenant = ajouterHeures(new Date(), 0) // même format que les champs : « 2026-12-14T18:30 »
    if (creation && formulaire.date_debut && formulaire.date_debut < maintenant) {
      erreurs.date_debut = 'Cette date est déjà passée.'
    }
    if (formulaire.date_debut && !formulaire.date_fin) erreurs.date_fin = 'Indiquez la fin, ou choisissez une durée ci-dessous.'
    if (formulaire.date_fin && !formulaire.date_debut) erreurs.date_debut = 'Indiquez aussi le début.'
    if (formulaire.date_debut && formulaire.date_fin && formulaire.date_fin <= formulaire.date_debut) {
      erreurs.date_fin = 'La fin doit être après le début.'
    }
  }
  if (numero === 2 && formulaire.lien_carte && !formulaire.lien_carte.startsWith('http')) {
    erreurs.lien_carte = 'Le lien doit commencer par https://'
  }
  if (numero === 3 && formulaire.visibilite === 'groupe' && !formulaire.groupe_id) {
    erreurs.groupe_id = 'Choisissez le groupe qui verra l\'événement.'
  }
  return erreurs
}

// EVT-01 et EVT-04 : le même assistant sert à créer et à modifier un événement
function EvenementFormulaire() {
  const { id } = useParams() // vide en création
  const navigate = useNavigate()

  const [formulaire, setFormulaire] = useState(formulaireVide)
  const [categories, setCategories] = useState([])
  const [mesGroupes, setMesGroupes] = useState(null) // null pendant le chargement (EVT-02)
  const [groupeActuel, setGroupeActuel] = useState(null) // en modification : le groupe déjà choisi
  const [etape, setEtape] = useState(0)
  const [plusLoin, setPlusLoin] = useState(0) // l'étape la plus avancée déjà atteinte
  const [sens, setSens] = useState(1) // 1 = on avance, -1 = on recule (pour l'animation)
  const [enCours, setEnCours] = useState(false)
  const [erreurs, setErreurs] = useState({})
  const [message, setMessage] = useState('')
  // En modification, le formulaire est prêt seulement quand l'événement est chargé
  const [pret, setPret] = useState(!id)
  const ecran = useRef(null)

  useEffect(() => {
    api.get('/categories').then((reponse) => setCategories(reponse.data))

    // En modification : on remplit le formulaire, et toutes les étapes sont accessibles
    if (id) {
      api.get(`/evenements/${id}`).then((reponse) => {
        const evenement = reponse.data.data
        const rempli = {}
        for (const champ in formulaireVide) {
          rempli[champ] = evenement[champ] ?? '' // null devient '' pour les champs de saisie
        }
        rempli.categorie_id = evenement.categorie.id
        setFormulaire(rempli)
        setGroupeActuel(evenement.groupe)
        setPlusLoin(etapes.length - 1)
        setPret(true)
      })
    }
  }, [id])

  // EVT-02 : mes groupes, relus quand on revient sur cette page (après avoir créé un groupe dans un autre onglet)
  useEffect(() => {
    function chargerGroupes() {
      api.get('/groupes').then((reponse) => setMesGroupes(reponse.data))
    }
    chargerGroupes()
    window.addEventListener('focus', chargerGroupes)
    return () => window.removeEventListener('focus', chargerGroupes)
  }, [])

  // À chaque changement d'étape : l'écran glisse depuis la droite (ou la gauche si on recule),
  // puis le focus va au titre de l'étape pour les personnes qui naviguent au clavier
  useLayoutEffect(() => {
    ecran.current.querySelector('.titre-etape')?.focus({ preventScroll: true })
    if (mouvementReduit()) {
      return
    }
    const animation = animate(ecran.current, {
      x: [sens * 40, 0], opacity: [0, 1], duration: 500, ease: 'outExpo',
      // À la fin, on retire le « transform » laissé par l'animation :
      // sinon la fenêtre du calendrier (position fixed) ne pourrait pas se coller en bas de l'écran du téléphone
      onComplete: () => ecran.current?.style.removeProperty('transform'),
    })
    return () => animation.pause()
  }, [etape, sens])

  // Pour les champs classiques (input, textarea, radio) : on lit le nom et la valeur dans l'événement
  function modifier(evenement) {
    changer(evenement.target.name, evenement.target.value)
  }

  // Pour nos composants (interrupteur, − / +, raccourcis) : on donne directement le nom et la valeur
  function changer(nom, valeur) {
    setFormulaire({ ...formulaire, [nom]: valeur })
    setErreurs({ ...erreurs, [nom]: undefined }) // l'erreur disparaît dès qu'on corrige
  }

  function allerA(numero) {
    setSens(numero > etape ? 1 : -1)
    setEtape(numero)
    setMessage('')
  }

  function suivant() {
    const erreursEtape = verifierEtape(etape, formulaire, !id)
    if (Object.keys(erreursEtape).length > 0) {
      setErreurs(erreursEtape)
      // On place le curseur dans le premier champ à corriger (après l'affichage des erreurs)
      const premierChamp = Object.keys(erreursEtape)[0]
      setTimeout(() => ecran.current.querySelector(`[name="${premierChamp}"]`)?.focus())
      return
    }
    setPlusLoin(Math.max(plusLoin, etape + 1))
    allerA(etape + 1)
  }

  async function enregistrer() {
    setEnCours(true)
    setErreurs({})
    setMessage('')

    try {
      // Création : POST. Modification : PUT. Les champs vides ('') arrivent à null côté Laravel.
      const reponse = id
        ? await api.put(`/evenements/${id}`, formulaire)
        : await api.post('/evenements', formulaire)
      navigate(`/evenements/${reponse.data.data.id}`)
    } catch (erreur) {
      const erreursApi = erreursDesChamps(erreur)
      setErreurs(erreursApi)
      setMessage(messageGeneral(erreur) || 'Certains champs sont à corriger.')

      // On ramène la personne à la première étape qui contient une erreur
      const etapeAvecErreur = etapes.findIndex((e) => e.champs.some((champ) => erreursApi[champ]))
      if (etapeAvecErreur !== -1) {
        allerA(etapeAvecErreur)
      }
    } finally {
      setEnCours(false)
    }
  }

  // Entrée dans un champ = « Suivant » (ou « Enregistrer » à la dernière étape)
  function envoyer(evenement) {
    evenement.preventDefault()
    if (etape === etapes.length - 1) {
      enregistrer()
    } else {
      suivant()
    }
  }

  // Un co-organisateur n'est pas forcément membre du groupe déjà choisi : on l'ajoute à ses propres groupes
  const groupeManquant = mesGroupes && groupeActuel && !mesGroupes.some((groupe) => groupe.id === groupeActuel.id)
  const groupes = groupeManquant ? [groupeActuel, ...mesGroupes] : mesGroupes

  const { Ecran } = etapes[etape]
  const derniere = etape === etapes.length - 1

  return (
    <MiseEnPageApp>
      <div className="mx-auto max-w-2xl">
        <Progression
          etapes={etapes.map((e) => e.titre)}
          actuelle={etape}
          accessible={(numero) => numero <= plusLoin}
          allerA={allerA}
        />

        <form onSubmit={envoyer} noValidate className="mt-8">
          {message && <Alerte type="erreur">{message}</Alerte>}

          {/* overflow-x-clip : l'écran qui glisse ne dépasse pas sur les côtés,
              mais le calendrier peut dépasser en bas de la carte */}
          <div className="overflow-x-clip rounded-3xl bg-creme">
            <div ref={ecran} className="p-6 sm:p-10">
              {!pret && <SqueletteFormulaire champs={4} />}
              {pret && <Ecran formulaire={formulaire} modifier={modifier} changer={changer}
                erreurs={erreurs} categories={categories} groupes={groupes} allerA={allerA} creation={!id} />}
            </div>
          </div>

          {/* Boutons : sur téléphone, collés juste au-dessus de la barre du menu (60 px + la barre de l'iPhone) */}
          <div className="sticky bottom-[calc(60px+env(safe-area-inset-bottom))] -mx-4 mt-6 flex items-center justify-between gap-3 bg-menthe-pale/95 px-4 py-4 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:backdrop-blur-none">
            {etape > 0 ? (
              <Bouton type="button" variante="secondaire" pleineLargeur={false} onClick={() => allerA(etape - 1)}>
                {/* En modification il y a trois boutons : sur téléphone, celui-ci ne montre que sa flèche */}
                <ArrowLeft size={18} /> <span className={id ? 'max-sm:sr-only' : ''}>Retour</span>
              </Bouton>
            ) : (
              <Bouton type="button" variante="secondaire" pleineLargeur={false} onClick={() => navigate(-1)}>Annuler</Bouton>
            )}

            <div className="flex gap-2 sm:gap-3">
              {/* En modification, on peut enregistrer sans passer par toutes les étapes */}
              {id && !derniere && (
                <Bouton type="button" variante="secondaire" pleineLargeur={false} onClick={enregistrer} enCours={enCours}>
                  Enregistrer
                </Bouton>
              )}
              <Bouton enCours={derniere && enCours} pleineLargeur={false}>
                {derniere ? (id ? 'Enregistrer' : 'Créer le brouillon') : <>Suivant <ArrowRight size={18} /></>}
              </Bouton>
            </div>
          </div>
        </form>
      </div>
    </MiseEnPageApp>
  )
}

export default EvenementFormulaire
