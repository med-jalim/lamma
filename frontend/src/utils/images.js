/*
  Adresse des images du site.
  - Pour l'instant : le dossier public/images du frontend.
  - Plus tard : Cloudflare R2. Il suffira de mettre l'adresse du bucket
    dans VITE_IMAGES_URL (par exemple https://images.uselamma.com), sans changer le code.
*/
const adresse = import.meta.env.VITE_IMAGES_URL ?? '/images'

export function image(nom) {
  return `${adresse}/${nom}`
}
