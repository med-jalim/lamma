import api from '../api/client'

/*
  Petits outils pour les fichiers : réduire une photo, et télécharger un fichier de l'API.
*/

/*
  Réduit une photo en carré de 256 × 256 pixels (JPEG), avant de l'envoyer au serveur.
  Une photo de téléphone pèse 3 à 5 Mo ; une fois réduite, environ 20 Ko.
  On découpe le plus grand carré possible au centre de la photo, puis on le dessine dans un <canvas>.
*/
export async function reduireImage(fichier, taille = 256) {
  const image = await createImageBitmap(fichier) // lit l'image dans le navigateur

  const cote = Math.min(image.width, image.height)
  const x = (image.width - cote) / 2
  const y = (image.height - cote) / 2

  const toile = document.createElement('canvas')
  toile.width = taille
  toile.height = taille
  toile.getContext('2d').drawImage(image, x, y, cote, cote, 0, 0, taille, taille)

  // toBlob transforme le dessin en fichier JPEG (qualité 85 %)
  return new Promise((resoudre) => toile.toBlob(resoudre, 'image/jpeg', 0.85))
}

/*
  Télécharge un fichier renvoyé par l'API (export des données, fichier .ics…).
  Un simple lien <a href> ne suffit pas : l'API demande le jeton de connexion, qu'Axios ajoute.
  On reçoit donc le fichier avec Axios, puis on crée un lien temporaire et on « clique » dessus.
*/
export async function telechargerDepuisApi(adresse, nomFichier) {
  const reponse = await api.get(adresse, { responseType: 'blob' })
  const lien = document.createElement('a')
  lien.href = URL.createObjectURL(reponse.data)
  lien.download = nomFichier
  lien.click()
  URL.revokeObjectURL(lien.href) // libère la mémoire
}
