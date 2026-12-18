import { useState } from 'react'
import { UserPlus, X } from 'lucide-react'
import api from '../api/client'
import { erreursDesChamps, messageGeneral } from '../api/erreurs'
import Champ from './Champ'
import Bouton from './Bouton'

/*
  Liste des co-organisateurs (EVT-07).
  Seul l'organisateur principal (peutGerer = true) peut en ajouter ou en retirer.
*/
function CoOrganisateurs({ evenementId, liste, peutGerer }) {
  const [personnes, setPersonnes] = useState(liste)
  const [email, setEmail] = useState('')
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)

  async function ajouter(evenement) {
    evenement.preventDefault()
    setEnCours(true)
    setErreur('')
    try {
      const reponse = await api.post(`/evenements/${evenementId}/co-organisateurs`, { email })
      setPersonnes([...personnes, reponse.data.co_organisateur])
      setEmail('')
    } catch (e) {
      setErreur(erreursDesChamps(e).email ?? messageGeneral(e))
    } finally {
      setEnCours(false)
    }
  }

  async function retirer(personne) {
    await api.delete(`/evenements/${evenementId}/co-organisateurs/${personne.id}`)
    setPersonnes(personnes.filter((p) => p.id !== personne.id))
  }

  return (
    <section aria-labelledby="titre-co-organisateurs" className="self-start rounded-3xl bg-creme p-6">
      <h2 id="titre-co-organisateurs" className="font-titre text-2xl">Co-organisateurs</h2>

      {personnes.length === 0 && <p className="mt-3 text-sm text-encre/60">Personne pour l'instant.</p>}
      <ul className="mt-3 space-y-2">
        {personnes.map((personne) => (
          <li key={personne.id} className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-menthe font-titre text-creme">{personne.prenom[0]}</span>
            <span className="flex-1 text-sm">{personne.prenom} {personne.nom}</span>
            {peutGerer && (
              <button type="button" onClick={() => retirer(personne)} aria-label={`Retirer ${personne.prenom}`}
                className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-encre/50 hover:bg-grenade/10 hover:text-grenade">
                <X size={16} />
              </button>
            )}
          </li>
        ))}
      </ul>

      {peutGerer && (
        <form onSubmit={ajouter} noValidate className="mt-4 space-y-3">
          <Champ label="Ajouter par e-mail" name="email-co" type="email" placeholder="ami@exemple.ma"
            value={email} onChange={(e) => setEmail(e.target.value)} erreur={erreur} />
          <Bouton variante="secondaire" enCours={enCours}><UserPlus size={18} /> Ajouter</Bouton>
        </form>
      )}
    </section>
  )
}

export default CoOrganisateurs
