import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Plus, Users } from 'lucide-react'
import api from '../api/client'
import MiseEnPageApp from '../components/MiseEnPageApp'
import Alerte from '../components/Alerte'
import Bouton from '../components/Bouton'
import Fenetre from '../components/Fenetre'
import FormulaireGroupe from '../components/groupe/FormulaireGroupe'
import ImageGroupe from '../components/groupe/ImageGroupe'
import { SqueletteGroupes } from '../components/Squelettes'
import { pluriel } from '../utils/pluriel'

/*
  « Mes groupes » (GRP-01) : les groupes de proches dont je fais partie,
  et la création d'un nouveau groupe dans une fenêtre.
*/
function Groupes() {
  const [groupes, setGroupes] = useState(null) // null tant que la liste n'est pas arrivée
  const [creation, setCreation] = useState(false) // la fenêtre « Nouveau groupe » est ouverte
  const navigate = useNavigate()
  const message = useLocation().state?.message // ex. « Vous avez quitté le groupe. »

  useEffect(() => {
    api.get('/groupes').then((reponse) => setGroupes(reponse.data))
  }, [])

  // Une fois créé, on ouvre directement le groupe pour y ajouter des membres
  function groupeCree(groupe) {
    navigate(`/groupes/${groupe.id}`, { state: { message: `« ${groupe.nom} » est prêt. Ajoutez vos proches !` } })
  }

  const aucunGroupe = groupes !== null && groupes.length === 0

  return (
    <MiseEnPageApp>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-menthe">Groupes</p>
          <h1 className="mt-2 font-titre text-5xl">Vos proches.</h1>
        </div>
        {/* Sans groupe, le bouton est dans le cadre vide plus bas (un seul bouton principal) */}
        {groupes && !aucunGroupe && (
          <Bouton type="button" pleineLargeur={false} onClick={() => setCreation(true)}>
            <Plus size={20} /> Créer un groupe
          </Bouton>
        )}
      </div>

      {message && <div className="mt-6"><Alerte type="succes">{message}</Alerte></div>}

      {groupes === null && <SqueletteGroupes />}

      {aucunGroupe && (
        <div className="apparaitre mt-8 flex flex-col items-center rounded-3xl border-2 border-dashed border-encre/15 px-6 py-14 text-center">
          <span className="grid size-16 place-items-center rounded-2xl bg-menthe text-creme"><Users size={30} /></span>
          <p className="mt-5 font-titre text-3xl">Aucun groupe pour l'instant</p>
          <p className="mt-2 max-w-md text-pretty text-encre/60">
            Créez « La famille » ou « Les amis du lycée » : au prochain repas, vous inviterez tout le monde en un clic.
          </p>
          <div className="mt-6">
            <Bouton type="button" pleineLargeur={false} onClick={() => setCreation(true)}><Plus size={20} /> Créer un groupe</Bouton>
          </div>
        </div>
      )}

      {groupes && groupes.length > 0 && (
        <ul className="apparaitre mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groupes.map((groupe) => (
            <li key={groupe.id} className="min-w-0">
              <Link to={`/groupes/${groupe.id}`}
                className="flex h-full gap-4 rounded-3xl bg-creme p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
                <ImageGroupe groupe={groupe} taille="size-16" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-titre text-2xl leading-tight">{groupe.nom}</span>
                  {groupe.description && <span className="mt-1 line-clamp-2 block text-sm text-encre/60">{groupe.description}</span>}
                  <span className="mt-2 flex items-center gap-2 text-sm">
                    <span className="tabular-nums text-encre/70">{pluriel(groupe.nb_membres, 'membre', 'membres')}</span>
                    {groupe.mon_role === 'admin' && (
                      <span className="rounded-full bg-orange/15 px-2 py-0.5 text-xs font-medium text-orange-fonce">Admin</span>
                    )}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Fenetre ouverte={creation} titre="Nouveau groupe" onFermer={() => setCreation(false)}>
        {/* Le formulaire n'existe que fenêtre ouverte : il repart à zéro à chaque fois */}
        {creation && <FormulaireGroupe onEnregistre={groupeCree} onAnnuler={() => setCreation(false)} />}
      </Fenetre>
    </MiseEnPageApp>
  )
}

export default Groupes
