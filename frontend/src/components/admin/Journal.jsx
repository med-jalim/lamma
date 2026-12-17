import { useEffect, useState } from 'react'
import api from '../../api/client'
import { messageGeneral } from '../../api/erreurs'
import Alerte from '../Alerte'
import { SqueletteListeAdmin } from '../Squelettes'
import { ACTIONS_JOURNAL } from '../../utils/admin'
import { dateCourte } from '../../utils/dates'

/*
  ADM-04 : le journal des actions sensibles (les 200 dernières), de la plus récente à la plus ancienne.
  Chaque ligne : qui, quoi, sur quoi, quand. Le journal se lit seulement : on ne peut rien y modifier.
*/
function Journal() {
  const [lignes, setLignes] = useState(null)
  const [erreur, setErreur] = useState(null)

  useEffect(() => {
    api.get('/admin/journal')
      .then((reponse) => setLignes(reponse.data))
      .catch((e) => setErreur(messageGeneral(e)))
  }, [])

  if (erreur) return <Alerte type="erreur">{erreur}</Alerte>
  if (!lignes) return <SqueletteListeAdmin />
  if (lignes.length === 0) {
    return <p className="rounded-3xl bg-creme p-8 text-center text-encre/60">Aucune action sensible pour l'instant.</p>
  }

  return (
    <ol className="divide-y divide-encre/10 rounded-3xl bg-creme px-5">
      {lignes.map((ligne) => (
        <li key={ligne.id} className="grid gap-1 py-4 sm:grid-cols-[11rem_1fr]">
          <time dateTime={ligne.date} className="text-sm tabular-nums text-encre/50">{dateCourte(ligne.date)}</time>
          <div>
            <p className="text-sm">
              <span className="font-medium">{ligne.par.prenom} {ligne.par.nom}</span>
              {ligne.par.role === 'admin' && <span className="text-encre/50"> (admin)</span>}{' '}
              {ACTIONS_JOURNAL[ligne.action] ?? ligne.action}
            </p>
            <p className="break-words text-sm text-encre/60">{ligne.objet}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export default Journal
