import api from '../api/client'

/*
  Petits outils pour les fichiers : réduire une photo, et télécharger un fichier de l'API.
*/

/*
  Réduit une photo avant de l'envoyer au serveur (par défaut : un carré de 256 × 256 pixels, en JPEG).
  Une photo de téléphone pèse 3 à 5 Mo ; une fois réduite, quelques dizaines de Ko.
  On découpe au centre de la photo la plus grande zone qui a la bonne forme (largeur / hauteur),
  puis on la dessine à la bonne taille dans un <canvas>.
  Exemple pour une couverture : reduireImage(fichier, 1200, 600)
*/
export async function reduireImage(fichier, largeur = 256, hauteur = largeur) {
  const image = await createImageBitmap(fichier) // lit l'image dans le navigateur

  // La zone découpée garde la forme voulue (ex. 2 fois plus large que haute pour 1200 × 600)
  const forme = largeur / hauteur
  let zoneLargeur = image.width
  let zoneHauteur = image.width / forme
  if (zoneHauteur > image.height) {
    zoneHauteur = image.height
    zoneLargeur = image.height * forme
  }
  const x = (image.width - zoneLargeur) / 2
  const y = (image.height - zoneHauteur) / 2

  const toile = document.createElement('canvas')
  toile.width = largeur
  toile.height = hauteur
  toile.getContext('2d').drawImage(image, x, y, zoneLargeur, zoneHauteur, 0, 0, largeur, hauteur)

  // toBlob transforme le dessin en fichier JPEG (qualité 80 %)
  return new Promise((resoudre) => toile.toBlob(resoudre, 'image/jpeg', 0.8))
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
