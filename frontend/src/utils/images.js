/*
  Toutes les images sont rangées dans Cloudflare R2, servies par https://media.uselamma.com
  - site/photos/  : les photos des pages publiques et de la galerie de couvertures (4 largeurs chacune)
  - site/images/  : les autres images du site (photos de l'écran de connexion, logo des e-mails...)
  - photos/ et couvertures/ : les fichiers envoyés par les utilisateurs (gérés par le backend)
  VITE_MEDIAS_URL permet de changer l'adresse sans toucher au code.
*/
export const MEDIAS = import.meta.env.VITE_MEDIAS_URL ?? 'https://media.uselamma.com'

// Une image du dossier site/images, ex. image('groupe-en-fete.webp')
export function image(nom) {
  return `${MEDIAS}/site/images/${nom}`
}
