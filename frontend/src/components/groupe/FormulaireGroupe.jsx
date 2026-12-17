import { useRef, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import api from '../../api/client'
import { erreursDesChamps, messageGeneral } from '../../api/erreurs'
import { reduireImage } from '../../utils/fichiers'
import Bouton from '../Bouton'
import Champ from '../Champ'
import Alerte from '../Alerte'

/*
  Le formulaire d'un groupe (GRP-01), dans une fenêtre.
  - sans « groupe » : création (nom, description et image facultative)
  - avec « groupe » : modification du nom et de la description
    (l'image se change directement sur la page du groupe)
  onEnregistre(groupe) reçoit le groupe renvoyé par l'API.
*/
function FormulaireGroupe({ groupe = null, onEnregistre, onAnnuler }) {
  const [nom, setNom] = useState(groupe?.nom ?? '')
  const [description, setDescription] = useState(groupe?.description ?? '')
  const [image, setImage] = useState(null) // l'image réduite, prête à envoyer
  const [apercu, setApercu] = useState('') // son adresse locale, pour l'afficher avant l'envoi
  const [erreurs, setErreurs] = useState({})
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)
  const fichier = useRef(null)

  // L'image choisie est réduite à un carré de 400 × 400 pixels dans le navigateur
  async function choisirImage(evenement) {
    const choisi = evenement.target.files[0]
    evenement.target.value = '' // pour pouvoir choisir à nouveau la même image
    if (!choisi) return
    try {
      const petite = await reduireImage(choisi, 400)
      setImage(petite)
      setApercu(URL.createObjectURL(petite))
    } catch {
      setErreurs({ image: 'Cette image ne peut pas être lue. Essayez une autre photo.' })
    }
  }

  async function enregistrer(evenement) {
    evenement.preventDefault()
    setErreurs({})
    setErreur('')
    setEnCours(true)
    try {
      let reponse
      if (groupe) {
        reponse = await api.put(`/groupes/${groupe.id}`, { nom, description })
      } else {
        // Une image s'envoie comme un fichier : on utilise FormData au lieu de JSON
        const formulaire = new FormData()
        formulaire.append('nom', nom)
        formulaire.append('description', description)
        if (image) formulaire.append('image', image, 'groupe.jpg')
        reponse = await api.post('/groupes', formulaire)
      }
      onEnregistre(reponse.data.groupe)
    } catch (e) {
      setErreurs(erreursDesChamps(e))
      setErreur(messageGeneral(e))
    } finally {
      setEnCours(false)
    }
  }

  return (
    <form onSubmit={enregistrer} noValidate className="space-y-4">
      {erreur && <Alerte type="erreur">{erreur}</Alerte>}

      {/* L'image, seulement à la création */}
      {!groupe && (
        <div className="flex items-center gap-4">
          {apercu ? (
            <img src={apercu} alt="" className="size-20 shrink-0 rounded-2xl object-cover" />
          ) : (
            <button type="button" onClick={() => fichier.current.click()} aria-label="Choisir une image"
              className="grid size-20 shrink-0 cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-encre/20 text-encre/50 hover:border-orange hover:text-orange">
              <ImagePlus size={24} />
            </button>
          )}
          <div className="text-sm">
            <button type="button" onClick={() => fichier.current.click()} className="cursor-pointer font-medium text-menthe hover:underline">
              {apercu ? 'Changer l\'image' : 'Ajouter une image'}
            </button>
            {apercu && (
              <button type="button" onClick={() => { setImage(null); setApercu('') }}
                className="ml-3 inline-flex cursor-pointer items-center gap-1 text-encre/60 hover:text-grenade">
                <X size={14} /> Retirer
              </button>
            )}
            <p className="mt-0.5 text-encre/60">Facultatif : une photo de famille, de la bande…</p>
            {erreurs.image && <p className="apparaitre mt-1 text-grenade">{erreurs.image}</p>}
          </div>
          <input ref={fichier} type="file" accept="image/jpeg,image/png,image/webp" onChange={choisirImage} className="hidden" />
        </div>
      )}

      <Champ label="Nom du groupe" name="nom" value={nom} onChange={(e) => setNom(e.target.value)}
        placeholder="La famille, Les amis du lycée…" maxLength={80} erreur={erreurs.nom} required />

      <div>
        <label htmlFor="description-groupe" className="mb-1.5 block text-sm font-medium">
          Description <span className="font-normal text-encre/50">(facultatif)</span>
        </label>
        <textarea id="description-groupe" rows={3} maxLength={500} value={description}
          onChange={(e) => setDescription(e.target.value)} placeholder="Qui fait partie du groupe ?"
          className="w-full rounded-xl border-2 border-encre/10 bg-creme px-4 py-3 outline-none transition-colors placeholder:text-encre/35 hover:border-encre/25 focus:border-orange" />
        {erreurs.description && <p className="apparaitre mt-1.5 text-sm text-grenade">{erreurs.description}</p>}
      </div>

      <div className="grid gap-2 pt-2 sm:grid-cols-2">
        <Bouton type="button" variante="secondaire" onClick={onAnnuler}>Annuler</Bouton>
        <Bouton enCours={enCours}>{groupe ? 'Enregistrer' : 'Créer le groupe'}</Bouton>
      </div>
    </form>
  )
}

export default FormulaireGroupe
