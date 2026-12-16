import { useEffect, useState } from 'react'
import { Check, Plus } from 'lucide-react'
import api from '../../api/client'
import Bouton from '../Bouton'
import IconeCategorie from '../IconeCategorie'
import { Bloc, ZoneChargement } from '../Squelettes'

/*
  TAC-05 : partir d'un modèle de liste (ex. Anniversaire → gâteau, bougies, décoration...).
  - categorieId : la catégorie de l'événement, choisie par défaut
  - titresExistants : les tâches déjà créées, marquées « déjà dans la liste »
  - onAjouter(categorieId) : demande au serveur d'ajouter les tâches du modèle
*/
function ModelesTaches({ categorieId, titresExistants, onAjouter, onFermer }) {
  const [modeles, setModeles] = useState([])
  const [choisi, setChoisi] = useState(categorieId)
  const [enCours, setEnCours] = useState(false)

  useEffect(() => {
    api.get('/modeles-taches').then((reponse) => setModeles(reponse.data))
  }, [])

  // Si la catégorie de l'événement n'a pas de modèle (ex. « Autre »), on montre le premier
  const modele = modeles.find((m) => m.id === choisi) ?? modeles[0]
  const nouvelles = modele ? modele.taches.filter((titre) => !titresExistants.includes(titre)) : []

  async function ajouter() {
    setEnCours(true)
    try {
      await onAjouter(modele.id)
    } finally {
      setEnCours(false)
    }
  }

  if (!modele) {
    return (
      <ZoneChargement libelle="Chargement des modèles…" className="space-y-3 rounded-3xl border-2 border-menthe/30 bg-menthe-pale p-5">
        <Bloc className="h-6 w-48" />
        {[1, 2, 3].map((n) => <Bloc key={n} className="h-4 w-2/3" />)}
        <Bloc className="h-12 w-52" />
      </ZoneChargement>
    )
  }

  return (
    <div className="apparaitre space-y-4 rounded-3xl border-2 border-menthe/30 bg-menthe-pale p-5">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-menthe">Partir d'un modèle</p>

      {/* Une pastille par catégorie */}
      <div className="flex flex-wrap gap-2">
        {modeles.map((m) => (
          <button key={m.id} type="button" onClick={() => setChoisi(m.id)} aria-pressed={m.id === modele.id}
            className={`flex h-10 cursor-pointer items-center gap-2 rounded-full border-2 px-4 text-sm transition-colors
              ${m.id === modele.id ? 'border-menthe bg-menthe text-creme' : 'border-encre/10 bg-creme hover:border-encre/30'}`}>
            <IconeCategorie nom={m.icone} taille={15} /> {m.libelle}
          </button>
        ))}
      </div>

      {/* Les tâches du modèle choisi */}
      <ul className="space-y-1.5">
        {modele.taches.map((titre) => {
          const dejaLa = titresExistants.includes(titre)
          return (
            <li key={titre} className={`flex items-center gap-2 text-sm ${dejaLa ? 'text-encre/45' : ''}`}>
              {dejaLa ? <Check size={16} className="text-menthe" /> : <Plus size={16} className="text-menthe" />}
              {titre}
              {dejaLa && <span className="text-xs">(déjà dans la liste)</span>}
            </li>
          )
        })}
      </ul>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Bouton type="button" variante="secondaire" pleineLargeur={false} onClick={onFermer}>Fermer</Bouton>
        <Bouton type="button" pleineLargeur={false} enCours={enCours} onClick={ajouter} disabled={enCours || nouvelles.length === 0}>
          {nouvelles.length === 0 ? 'Tout est déjà ajouté' : `Ajouter ${nouvelles.length} tâche(s)`}
        </Bouton>
      </div>
    </div>
  )
}

export default ModelesTaches
