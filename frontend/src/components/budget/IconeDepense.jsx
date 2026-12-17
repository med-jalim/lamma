import { Car, CupSoda, Gift, KeyRound, Receipt, ShoppingBasket, Sparkles } from 'lucide-react'

// L'icône Lucide de chaque catégorie de dépense (le nom vient de la table categories_depense)
const icones = {
  'shopping-basket': ShoppingBasket,
  'cup-soda': CupSoda,
  sparkles: Sparkles,
  'key-round': KeyRound,
  car: Car,
  gift: Gift,
  receipt: Receipt,
}

function IconeDepense({ nom, taille = 18 }) {
  const Icone = icones[nom] ?? Receipt
  return <Icone size={taille} aria-hidden="true" />
}

export default IconeDepense
