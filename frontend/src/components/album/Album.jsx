import { useEffect, useState } from 'react'
import { Download, Heart, Images, MessageCircle, Play, Trash2 } from 'lucide-react'
import api from '../../api/client'
import { messageGeneral } from '../../api/erreurs'
import Alerte from '../Alerte'
import FenetreConfirmation from '../FenetreConfirmation'
import { SqueletteAlbum } from '../Squelettes'
import Visionneuse from './Visionneuse'
import ZoneEnvoi from './ZoneEnvoi'
import { telechargerDepuisApi } from '../../utils/fichiers'
import { pluriel } from '../../utils/pluriel'

/*
  Module Album (MED-01 à MED-06) : l'onglet « Album » de la page d'un événement.
  - En haut : la zone d'envoi (pour les participants confirmés) et le téléchargement des photos en ZIP
  - Ensuite : la grille des miniatures ; un clic ouvre la visionneuse en plein écran
  - evenementId, titre : l'événement (le titre sert au nom du fichier ZIP)
*/
function Album({ evenementId, titre }) {
  const [album, setAlbum] = useState(null)       // { medias, peut_ajouter }
  const [erreurChargement, setErreurChargement] = useState(null)
  const [ouvert, setOuvert] = useState(null)     // le rang du média affiché en plein écran (null = aucun)
  const [aSupprimer, setASupprimer] = useState(null)
  const [suppressionEnCours, setSuppressionEnCours] = useState(false)
  const [zipEnCours, setZipEnCours] = useState(false)
  const [message, setMessage] = useState(null)   // { type, texte }

  function charger() {
    return api.get(`/evenements/${evenementId}/medias`).then((reponse) => setAlbum(reponse.data))
  }

  useEffect(() => {
    api.get(`/evenements/${evenementId}/medias`)
      .then((reponse) => setAlbum(reponse.data))
      .catch((erreur) => setErreurChargement(messageGeneral(erreur)))
  }, [evenementId])

  async function apresEnvoi(texte) {
    await charger()
    setMessage({ type: 'succes', texte })
  }

  // MED-05 : un « j'aime » change seulement ce média dans la liste (pas besoin de tout recharger)
  function aime(id, { j_aime, nb_likes }) {
    setAlbum((avant) => ({
      ...avant,
      medias: avant.medias.map((media) => (media.id === id ? { ...media, j_aime, nb_likes } : media)),
    }))
  }

  // MED-05 : après un commentaire, le compteur de la photo change dans la grille
  function commente(id, nombre) {
    setAlbum((avant) => ({
      ...avant,
      medias: avant.medias.map((media) => (media.id === id ? { ...media, nb_commentaires: nombre } : media)),
    }))
  }

  async function supprimer() {
    setSuppressionEnCours(true)
    try {
      const reponse = await api.delete(`/medias/${aSupprimer.id}`)
      setOuvert(null)
      await charger()
      setMessage({ type: 'succes', texte: reponse.data.message })
    } catch (erreur) {
      setMessage({ type: 'erreur', texte: messageGeneral(erreur) })
    }
    setSuppressionEnCours(false)
    setASupprimer(null)
  }

  // MED-04 : toutes les photos dans un fichier ZIP
  async function telechargerZip() {
    setZipEnCours(true)
    try {
      const nom = `photos-${titre.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.zip`
      await telechargerDepuisApi(`/evenements/${evenementId}/medias/zip`, nom)
    } catch {
      setMessage({ type: 'erreur', texte: 'Le téléchargement n\'a pas abouti. Réessayez dans un instant.' })
    }
    setZipEnCours(false)
  }

  if (erreurChargement) {
    return <div className="mt-8"><Alerte type="erreur">{erreurChargement}</Alerte></div>
  }
  if (!album) {
    return <SqueletteAlbum />
  }

  const { medias, peut_ajouter: peutAjouter } = album
  const nbPhotos = medias.filter((media) => media.type === 'photo').length
  const nbVideos = medias.length - nbPhotos
  const resume = [nbPhotos > 0 && pluriel(nbPhotos, 'photo', 'photos'), nbVideos > 0 && pluriel(nbVideos, 'vidéo', 'vidéos')].filter(Boolean).join(' · ')

  return (
    <div className="mt-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-titre text-2xl">Album</h2>
          <p className="mt-1 text-sm text-encre/60">{resume || 'Les souvenirs de la rencontre, partagés entre vous.'}</p>
        </div>
        {nbPhotos > 0 && (
          <button type="button" onClick={telechargerZip} disabled={zipEnCours}
            className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-encre/10 bg-creme px-4 text-sm font-medium hover:border-encre/30 disabled:cursor-wait disabled:opacity-60">
            <Download size={16} aria-hidden="true" /> {zipEnCours ? 'Préparation du ZIP…' : 'Toutes les photos (ZIP)'}
          </button>
        )}
      </div>

      {peutAjouter && <ZoneEnvoi evenementId={evenementId} onAjoutes={apresEnvoi} />}
      {message && <Alerte type={message.type}>{message.texte}</Alerte>}

      {medias.length === 0 ? (
        // État vide (quand on ne peut pas ajouter, la zone d'envoi n'est pas là pour guider)
        !peutAjouter && (
          <div className="rounded-3xl border-2 border-dashed border-encre/10 p-8 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-menthe-pale text-menthe"><Images size={26} aria-hidden="true" /></span>
            <p className="mt-4 font-titre text-xl">L'album est encore vide</p>
            <p className="mx-auto mt-2 max-w-sm text-pretty text-sm text-encre/60">
              Les photos et vidéos partagées par les participants apparaîtront ici. Confirmez votre venue pour ajouter les vôtres.
            </p>
          </div>
        )
      ) : (
        // MED-04 : la grille de miniatures carrées
        <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-5">
          {medias.map((media, rang) => (
            <li key={media.id} className="min-w-0">
              <button type="button" onClick={() => setOuvert(rang)}
                aria-label={`${media.type === 'photo' ? 'Photo' : 'Vidéo'} de ${media.est_a_moi ? 'vous' : media.auteur.prenom}, ouvrir en grand`}
                className="group relative block aspect-square w-full cursor-pointer overflow-hidden rounded-xl bg-encre/10">
                {media.type === 'photo' ? (
                  <img src={media.miniature ?? media.fichier} alt="" loading="lazy" width="400" height="400"
                    className="size-full object-cover transition duration-300 group-hover:scale-105" />
                ) : (
                  <>
                    {/* « #t=0.5 » : le navigateur affiche l'image de la vidéo à une demi-seconde, comme miniature */}
                    {/* ux-lint-disable-next-line video-without-captions */}
                    <video src={`${media.fichier}#t=0.5`} preload="metadata" muted playsInline className="size-full object-cover" />
                    <span className="absolute inset-0 grid place-items-center bg-encre/20">
                      <span className="grid size-10 place-items-center rounded-full bg-encre/60 text-creme"><Play size={18} className="ml-0.5" aria-hidden="true" /></span>
                    </span>
                  </>
                )}
                {/* Les « j'aime » et les commentaires, en petit sur la miniature */}
                {(media.nb_likes > 0 || media.nb_commentaires > 0) && (
                  <span className="absolute bottom-1.5 left-1.5 flex items-center gap-2 rounded-full bg-encre/60 px-2 py-0.5 text-xs text-creme tabular-nums">
                    {media.nb_likes > 0 && (
                      <span className="flex items-center gap-1"><Heart size={12} className={media.j_aime ? 'fill-orange text-orange' : ''} aria-hidden="true" /> {media.nb_likes}</span>
                    )}
                    {media.nb_commentaires > 0 && (
                      <span className="flex items-center gap-1"><MessageCircle size={12} aria-hidden="true" /> {media.nb_commentaires}</span>
                    )}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      <Visionneuse evenementId={evenementId} medias={medias} rang={ouvert} onChanger={setOuvert} onFermer={() => setOuvert(null)}
        onAime={aime} onSupprimer={setASupprimer} onCommente={commente} />

      <FenetreConfirmation
        ouverte={aSupprimer !== null}
        titre="Retirer ce fichier de l'album ?"
        texte="Il sera supprimé pour tout le monde, ainsi que ses « j'aime »."
        libelle="Supprimer"
        Icone={Trash2}
        enCours={suppressionEnCours}
        onConfirmer={supprimer}
        onAnnuler={() => setASupprimer(null)}
      />
    </div>
  )
}

export default Album
