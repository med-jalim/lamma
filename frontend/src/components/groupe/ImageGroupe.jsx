import { Users } from 'lucide-react'

/*
  L'image d'un groupe, ou une icône sur fond menthe si le groupe n'en a pas.
  taille : une classe Tailwind de taille, par exemple "size-14" ou "size-24".
*/
function ImageGroupe({ groupe, taille = 'size-14', className = '' }) {
  if (groupe.image) {
    return <img src={groupe.image} alt="" className={`${taille} shrink-0 rounded-2xl object-cover ${className}`} />
  }
  return (
    <span aria-hidden="true" className={`${taille} grid shrink-0 place-items-center rounded-2xl bg-menthe text-creme ${className}`}>
      <Users className="size-1/2" />
    </span>
  )
}

export default ImageGroupe
