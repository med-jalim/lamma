import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Users } from 'lucide-react'
import api from '../api/client'
import { messageGeneral } from '../api/erreurs'
import MiseEnPageApp from '../components/MiseEnPageApp'
import Alerte from '../components/Alerte'
import Bouton from '../components/Bouton'
import ImageGroupe from '../components/groupe/ImageGroupe'
import { Bloc, ZoneChargement } from '../components/Squelettes'
import { pluriel } from '../utils/pluriel'

/*
  GRP-02 : rejoindre un groupe grâce à son lien (/groupes/rejoindre/:jeton).
  On montre d'abord le groupe ; la personne choisit de le rejoindre.
  Il faut être connecté : sinon, on passe par la connexion, puis on revient ici.
*/
function RejoindreGroupe() {
  const { jeton } = useParams()
  const navigate = useNavigate()
  const [groupe, setGroupe] = useState(null)
  const [invalide, setInvalide] = useState(false)
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)

  useEffect(() => {
    api.get(`/groupes/rejoindre/${jeton}`)
      .then((reponse) => setGroupe(reponse.data))
      .catch(() => setInvalide(true))
  }, [jeton])

  async function rejoindre() {
    setEnCours(true)
    setErreur('')
    try {
      const reponse = await api.post(`/groupes/rejoindre/${jeton}`)
      navigate(`/groupes/${reponse.data.id}`, { state: { message: reponse.data.message } })
    } catch (e) {
      setErreur(messageGeneral(e))
      setEnCours(false)
    }
  }

  return (
    <MiseEnPageApp>
      <div className="mx-auto max-w-md">
        {invalide && (
          <div className="rounded-3xl bg-creme p-8 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-encre/10 text-encre/60"><Users size={26} /></span>
            <p className="mt-4 font-titre text-3xl">Ce lien ne marche plus</p>
            <p className="mt-2 text-encre/60">Le groupe a peut-être changé de lien. Demandez le nouveau à la personne qui vous l'a envoyé.</p>
            <Link to="/groupes" className="mt-5 inline-block font-medium text-menthe hover:underline">Voir mes groupes</Link>
          </div>
        )}

        {!invalide && !groupe && (
          <ZoneChargement libelle="Chargement du groupe…" className="flex flex-col items-center rounded-3xl bg-creme p-8">
            <Bloc className="size-24 rounded-3xl" />
            <Bloc className="mt-5 h-9 w-2/3" />
            <Bloc className="mt-3 h-4 w-1/2" />
            <Bloc className="mt-6 h-12 w-full" />
          </ZoneChargement>
        )}

        {groupe && (
          <div className="apparaitre flex flex-col items-center rounded-3xl bg-creme p-8 text-center">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-menthe">Invitation à rejoindre</p>
            <ImageGroupe groupe={groupe} taille="size-24" className="mt-5 rounded-3xl" />
            <h1 className="mt-5 break-words font-titre text-4xl leading-tight">{groupe.nom}</h1>
            {groupe.description && <p className="mt-2 text-pretty text-encre/70">{groupe.description}</p>}
            <p className="mt-2 text-sm tabular-nums text-encre/60">{pluriel(groupe.nb_membres, 'membre', 'membres')}</p>

            {erreur && <div className="mt-5 w-full text-left"><Alerte type="erreur">{erreur}</Alerte></div>}

            <div className="mt-6 w-full">
              {groupe.deja_membre ? (
                <>
                  <p className="mb-3 text-sm text-encre/70">Vous faites déjà partie de ce groupe.</p>
                  <Link to={`/groupes/${groupe.id}`} className="flex h-12 items-center justify-center rounded-xl bg-orange font-medium transition hover:bg-orange-fonce">
                    Ouvrir le groupe
                  </Link>
                </>
              ) : (
                <Bouton type="button" enCours={enCours} onClick={rejoindre}>Rejoindre le groupe</Bouton>
              )}
            </div>
          </div>
        )}
      </div>
    </MiseEnPageApp>
  )
}

export default RejoindreGroupe
