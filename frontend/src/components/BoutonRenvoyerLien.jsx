import { useState } from 'react'
import api from '../api/client'

// Bouton « Renvoyer le lien de vérification » (AUT-02)
function BoutonRenvoyerLien({ email }) {
  const [etat, setEtat] = useState('pret') // pret → envoi → envoye

  async function renvoyer() {
    setEtat('envoi')
    try {
      await api.post('/email/renvoyer', { email })
      setEtat('envoye')
    } catch {
      setEtat('pret') // par exemple trop de tentatives : on laisse réessayer plus tard
    }
  }

  if (etat === 'envoye') {
    return <span className="font-medium text-menthe">Nouveau lien envoyé.</span>
  }

  return (
    <button
      type="button"
      onClick={renvoyer}
      disabled={etat === 'envoi'}
      className="cursor-pointer font-medium underline underline-offset-4 hover:text-orange-fonce disabled:opacity-60"
    >
      {etat === 'envoi' ? 'Envoi…' : 'Renvoyer le lien'}
    </button>
  )
}

export default BoutonRenvoyerLien
