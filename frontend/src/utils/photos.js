import { MEDIAS } from './images'

/*
  Les photos des pages publiques. Elles viennent d'Unsplash (licence gratuite : https://unsplash.com/license)
  et sont rangées dans notre Cloudflare R2, en WebP, en 4 largeurs : 480, 800, 1200 et 1600 pixels.
  On garde ici le nom de l'auteur et la page Unsplash de chaque photo, pour savoir d'où elle vient.
  Ce sont des photos d'illustration, à remplacer un jour par les nôtres.
*/
export const photos = {
  tableRonde: { id: 'photo-1755811248324-c70c1f10a7fd', auteur: 'Aurela Redenica', page: 'EH4Vn4QgZFg', alt: 'Des mains se servent autour d\'une table ronde couverte de plats' },
  grandeTablee: { id: 'photo-1592417817038-d13fd7342605', auteur: 'Luisa Brimble', page: 'aFzg83dvnAI', alt: 'Une grande tablée vue d\'en haut, chacun se sert' },
  theVerse: { id: 'photo-1591299089616-c9604047b1a6', auteur: 'Jaida Stewart', page: 'Bmek6EYG9Uk', alt: 'Du thé à la menthe versé de haut dans un verre' },
  theTapis: { id: 'photo-1715017245474-5533582014a3', auteur: 'Zeki Okur', page: '3__6fLuonXI', alt: 'Un verre de thé posé sur une table au tapis coloré' },
  verresMenthe: { id: 'photo-1567708415681-d1d249e182eb', auteur: 'Massimo Adami', page: 'Lj6OgKfNkdI', alt: 'Des verres de thé à la menthe fraîche' },
  couscous: { id: 'photo-1541518763669-27fef04b14ea', auteur: 'Louis Hansel', page: 'k2ZCm7LCj8E', alt: 'Un couscous aux légumes dans un plat décoré' },
  tajine: { id: 'photo-1661083098412-054431ab7112', auteur: 'sour moha', page: '5t2SP3vQz28', alt: 'Un tajine servi à table' },
  dattesThe: { id: 'photo-1633678009985-313654d2c8a5', auteur: 'Rauf Alvi', page: 'kZWFqcucHI8', alt: 'Des dattes, une théière et un verre d\'eau pour rompre le jeûne' },
  mainDattes: { id: 'photo-1633677658536-23a910ed6b51', auteur: 'Rauf Alvi', page: 'rZnMFlvGvxE', alt: 'Une main tient un bol de dattes à côté d\'un chapelet' },
  gateauBougies: { id: 'photo-1545696563-af8f6ec2295a', auteur: 'Aneta Pawlik', page: 'd8s13D29QiE', alt: 'Un gâteau d\'anniversaire avec ses bougies allumées' },
  allee: { id: 'photo-1624802281325-95e267411eeb', auteur: 'rigel', page: 'M8rnU3rHXQY', alt: 'Une allée de tapis rouges bordée de lanternes pour une fête' },
  henneCadeaux: { id: 'photo-1730138872570-a682a847677e', auteur: 'Fadya Azhary', page: '_nixibo1M5I', alt: 'Des mains au henné tiennent un bouquet de fleurs' },
  mainsHenne: { id: 'photo-1716672042560-c59ebb0805e6', auteur: 'Areej Amin', page: 'SFKTFNBSiYw', alt: 'Deux mains décorées de henné' },
  piqueNique: { id: 'photo-1513420901937-0b9c3ddb6b49', auteur: 'britt gaiser', page: 'hIdPvJCdvag', alt: 'Un pique-nique vu d\'en haut, nappe et plats à partager' },
  plage: { id: 'photo-1504884109755-c79cbd7de514', auteur: 'Aziz Acharki', page: 'NLtxqCD8SNA', alt: 'Silhouettes sur une plage au coucher du soleil' },
  gateauxMarocains: { id: 'photo-1784386124506-617d0bec2e02', auteur: 'Hicham Rachidi', page: 'zNwEeU0AOaM', alt: 'Un plateau de gâteaux marocains traditionnels' },
  fruitsSecs: { id: 'photo-1586451817298-aa7ed94343f2', auteur: 'Catherine OLLART', page: '0FNbUCLZ41M', alt: 'Des fruits secs et du pain dans des plats en céramique' },
  terrasses: { id: 'photo-1675782357250-8329a7677819', auteur: 'Danai Tsoutreli', page: 'Eou64KMSS-U', alt: 'Les terrasses d\'une médina sous le soleil' },
  bolPartage: { id: 'photo-1578515637272-e4afe0b8ec82', auteur: 'Dan DeAlmeida', page: '4aM_QE-HRLw', alt: 'Deux personnes se passent un bol de nourriture' },
  assiettes: { id: 'photo-1547573854-74d2a71d0826', auteur: 'Stefan Vladimirov', page: 'Q_Moi2xjieU', alt: 'Des assiettes garnies sur une table en bois, vues d\'en haut' },
  goutersEte: { id: 'photo-1618031312993-f93038f30365', auteur: 'Jojo Yuen', page: 'IeJ2G9xepUg', alt: 'Un goûter entre amis en plein air' },
}

// Les largeurs rangées dans R2 pour chaque photo
const LARGEURS = [480, 800, 1200, 1600]

/*
  L'adresse d'une photo, dans la plus petite largeur qui suffit.
  Ex. urlPhoto(photos.couscous, 700) → https://media.uselamma.com/site/photos/photo-1541...-800.webp
  La photo n'est pas recadrée : son cadre (aspect-[4/3], h-80...) et object-cover s'en chargent.
*/
export function urlPhoto(photo, largeur) {
  const choisie = LARGEURS.find((l) => l >= largeur) ?? 1600
  return `${MEDIAS}/site/photos/${photo.id}-${choisie}.webp`
}
