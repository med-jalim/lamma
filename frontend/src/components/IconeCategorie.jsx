import { Cake, Calendar, Heart, MapPin, PartyPopper, Plane, Utensils } from 'lucide-react'

// L'icône Lucide de chaque catégorie (le nom vient de la base de données)
const icones = {
  cake: Cake,
  heart: Heart,
  'party-popper': PartyPopper,
  'map-pin': MapPin,
  plane: Plane,
  utensils: Utensils,
  calendar: Calendar,
}

// Affiche l'icône d'une catégorie. Exemple : <IconeCategorie nom="cake" taille={16} />
function IconeCategorie({ nom, taille = 16 }) {
  const Icone = icones[nom] ?? Calendar
  return <Icone size={taille} aria-hidden="true" />
}

export default IconeCategorie
