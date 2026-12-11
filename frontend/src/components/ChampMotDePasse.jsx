import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import Champ from './Champ'

// Champ mot de passe avec un bouton pour afficher ou cacher ce qui est tapé
function ChampMotDePasse(props) {
  const [visible, setVisible] = useState(false)

  return (
    <Champ type={visible ? 'text' : 'password'} className="pr-12" {...props}>
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? 'Cacher le mot de passe' : 'Afficher le mot de passe'}
        className="absolute right-1 top-1 grid h-10 w-10 cursor-pointer place-items-center rounded-lg text-encre/50 hover:text-encre"
      >
        {visible ? <EyeOff size={20} /> : <Eye size={20} />}
      </button>
    </Champ>
  )
}

export default ChampMotDePasse
