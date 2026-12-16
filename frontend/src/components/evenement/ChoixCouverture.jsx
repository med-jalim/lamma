import { useRef, useState } from 'react'
import { Check, ImagePlus, Trash2 } from 'lucide-react'
import api from '../../api/client'
import { erreursDesChamps, messageGeneral } from '../../api/erreurs'
import Fenetre from '../Fenetre'
import { photos, urlPhoto } from '../../utils/photos'
import { reduireImage } from '../../utils/fichiers'

// Les photos proposées dans la galerie (déjà utilisées sur le site public)
const galerie = ['grandeTablee', 'tableRonde', 'couscous', 'theVerse', 'gateauBougies', 'mainsHenne', 'piqueNique', 'plage', 'gateauxMarocains']
  .map((cle) => photos[cle])

// La taille d'une couverture : 1200 × 600 (deux fois plus large que haute)
const LARGEUR = 1200
const HAUTEUR = 600

/*
  EVT-01 : fenêtre pour choisir la couverture d'un événement.
  - une photo de la galerie (on enregistre son adresse), ou
  - sa propre photo (réduite à 1200 × 600 dans le navigateur, puis envoyée)
  onChangement(evenement) : appelée avec l'événement à jour renvoyé par l'API
*/
function ChoixCouverture({ evenement, ouverte, onFermer, onChangement }) {
  const [enCours, setEnCours] = useState('') // l'adresse choisie, 'envoi' ou 'retrait'
  const [erreur, setErreur] = useState('')
  const fichier = useRef(null)

  // Envoie la demande, met la page à jour et ferme la fenêtre
  async function enregistrer(etat, requete) {
    setEnCours(etat)
    setErreur('')
    try {
      const reponse = await requete()
      onChangement(reponse.data.data ?? { ...evenement, couverture: null })
      onFermer()
    } catch (e) {
      setErreur(e.response ? (erreursDesChamps(e).image ?? erreursDesChamps(e).galerie ?? messageGeneral(e)) : 'Cette image ne peut pas être lue. Essayez une autre photo.')
    } finally {
      setEnCours('')
    }
  }

  function choisirDansLaGalerie(adresse) {
    enregistrer(adresse, () => api.post(`/evenements/${evenement.id}/couverture`, { galerie: adresse }))
  }

  function envoyerMaPhoto(e) {
    const choisi = e.target.files[0]
    e.target.value = '' // pour pouvoir choisir à nouveau la même photo
    if (!choisi) return
    enregistrer('envoi', async () => {
      const formulaire = new FormData()
      formulaire.append('image', await reduireImage(choisi, LARGEUR, HAUTEUR), 'couverture.jpg')
      return api.post(`/evenements/${evenement.id}/couverture`, formulaire)
    })
  }

  function retirer() {
    enregistrer('retrait', () => api.delete(`/evenements/${evenement.id}/couverture`))
  }

  return (
    <Fenetre ouverte={ouverte} titre="Image de couverture" onFermer={onFermer}>
      <p className="text-sm text-encre/70">Elle s'affiche en haut de la page de l'événement et de l'invitation.</p>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {galerie.map((photo) => {
          const adresse = urlPhoto(photo, LARGEUR, HAUTEUR)
          const choisie = evenement.couverture === adresse
          return (
            <button key={photo.id} type="button" onClick={() => choisirDansLaGalerie(adresse)} disabled={enCours !== ''}
              aria-label={photo.alt} aria-pressed={choisie}
              className={`relative aspect-[2/1] cursor-pointer overflow-hidden rounded-xl outline-offset-2 transition hover:opacity-85 disabled:cursor-wait
                ${choisie ? 'outline-3 outline-orange' : ''} ${enCours === adresse ? 'motion-safe:animate-pulse' : ''}`}>
              <img src={urlPhoto(photo, 300, 150)} alt="" loading="lazy" width={300} height={150} className="size-full object-cover" />
              {choisie && <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-orange text-encre"><Check size={14} /></span>}
            </button>
          )
        })}
      </div>

      <button type="button" onClick={() => fichier.current.click()} disabled={enCours !== ''}
        className="mt-3 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-encre/20 font-medium hover:border-encre/40 disabled:cursor-wait">
        <ImagePlus size={18} /> {enCours === 'envoi' ? 'Envoi…' : 'Utiliser ma propre photo'}
      </button>
      <input ref={fichier} type="file" accept="image/jpeg,image/png,image/webp" onChange={envoyerMaPhoto} className="hidden" />

      {erreur && <p className="apparaitre mt-2 text-sm text-grenade">{erreur}</p>}

      {evenement.couverture && (
        <button type="button" onClick={retirer} disabled={enCours !== ''}
          className="mt-4 inline-flex cursor-pointer items-center gap-1.5 text-sm text-encre/60 underline hover:text-grenade">
          <Trash2 size={14} /> Retirer la couverture
        </button>
      )}
    </Fenetre>
  )
}

export default ChoixCouverture
