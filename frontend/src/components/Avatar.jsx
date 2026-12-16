/*
  La photo de profil d'une personne, ou la première lettre de son prénom si elle n'a pas de photo.
  taille : une classe Tailwind de taille, par exemple "size-9" ou "size-24".
*/
function Avatar({ utilisateur, taille = 'size-9', className = '' }) {
  if (utilisateur.photo) {
    return <img src={utilisateur.photo} alt="" className={`${taille} shrink-0 rounded-full object-cover ${className}`} />
  }
  return (
    <span aria-hidden="true" className={`${taille} grid shrink-0 place-items-center rounded-full bg-menthe font-titre text-creme ${className}`}>
      {utilisateur.prenom[0]}
    </span>
  )
}

export default Avatar
