import axios from 'axios'
import api from '../api/client'
import { reduireImage } from './fichiers'

/*
  MED-01 à MED-03 : envoyer des photos et des vidéos dans l'album, en trois temps.
  1. preparer : on annonce les fichiers à notre serveur ; il vérifie les formats et les tailles,
     et renvoie pour chacun une adresse d'envoi signée vers Cloudflare R2
  2. on envoie chaque fichier DIRECTEMENT dans R2 (notre serveur ne le voit jamais passer :
     une vidéo de 200 Mo ne l'encombre pas)
  3. on confirme : le serveur vérifie que les fichiers sont arrivés et les ajoute à l'album
*/

// MED-03 : les mêmes limites que le serveur, pour prévenir tout de suite (sans attendre la réponse)
export const FORMATS = {
  'image/jpeg': { type: 'photo', max: 10 },
  'image/png': { type: 'photo', max: 10 },
  'image/webp': { type: 'photo', max: 10 },
  'video/mp4': { type: 'video', max: 200 },
  'video/quicktime': { type: 'video', max: 200 },
}
export const ACCEPTES = Object.keys(FORMATS).join(',')
const MO = 1024 * 1024

// Renvoie un message d'erreur si le fichier ne respecte pas les limites, sinon null
export function verifierFichier(fichier) {
  const format = FORMATS[fichier.type]
  if (!format) {
    return `« ${fichier.name} » n'est pas accepté : photos JPG, PNG ou WebP, vidéos MP4 ou MOV.`
  }
  if (fichier.size > format.max * MO) {
    return `« ${fichier.name} » est trop lourd (${format.max} Mo au plus pour une ${format.type}).`
  }
  return null
}

/*
  Envoie une liste de fichiers (déjà vérifiés).
  - surProgression(rang, pourcentage) : appelée pendant l'envoi de chaque fichier, pour la barre de progression
  Renvoie le message du serveur, par exemple « 3 fichiers ajoutés à l'album. »
*/
export async function envoyerMedias(evenementId, fichiers, surProgression) {
  // La miniature carrée de chaque photo, fabriquée dans le navigateur (MED-02). Pas de miniature pour une vidéo.
  const miniatures = await Promise.all(fichiers.map((fichier) =>
    FORMATS[fichier.type].type === 'photo' ? reduireImage(fichier, 400) : null))

  // 1. Préparer
  const { data } = await api.post(`/evenements/${evenementId}/medias/preparer`, {
    fichiers: fichiers.map((fichier, rang) => ({
      nom: fichier.name,
      type: fichier.type,
      taille: fichier.size,
      taille_miniature: miniatures[rang]?.size ?? null,
    })),
  })

  // 2. Envoyer dans R2, tous les fichiers en même temps.
  // On utilise axios directement (et pas notre client « api ») : R2 ne doit pas recevoir notre jeton de connexion.
  // Si R2 refuse ou si la connexion coupe, on remplace l'erreur technique par une phrase claire.
  await Promise.all(data.envois.map(async (envoi, rang) => {
    if (envoi.url_miniature) {
      await axios.put(envoi.url_miniature, miniatures[rang], { headers: { 'Content-Type': 'image/jpeg' } })
    }
    await axios.put(envoi.url_envoi, fichiers[rang], {
      headers: { 'Content-Type': fichiers[rang].type },
      onUploadProgress: (progression) => surProgression(rang, Math.round((progression.loaded / progression.total) * 100)),
    })
  })).catch(() => {
    throw new Error('L\'envoi vers le stockage n\'a pas abouti. Vérifiez votre connexion et réessayez.')
  })

  // 3. Confirmer
  const confirmation = await api.post(`/evenements/${evenementId}/medias`, {
    medias: data.envois.map((envoi) => ({ fichier: envoi.fichier, miniature: envoi.miniature })),
  })
  return confirmation.data.message
}
