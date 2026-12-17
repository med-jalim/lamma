import { useEffect, useState } from 'react'
import { EyeOff, Flag, ShieldCheck } from 'lucide-react'
import api from '../../api/client'
import { messageGeneral } from '../../api/erreurs'
import Alerte from '../Alerte'
import FenetreConfirmation from '../FenetreConfirmation'
import { SqueletteListeAdmin } from '../Squelettes'
import { ilYa } from '../../utils/dates'

const LIBELLES_STATUT = {
  traite: { texte: 'Masqué', couleur: 'bg-grenade/10 text-grenade' },
  rejete: { texte: 'Laissé en ligne', couleur: 'bg-menthe/15 text-menthe' },
}

/*
  ADM-02 : traiter les signalements de médias, commentaires et événements.
  Pour chaque signalement : le contenu visé (photo, texte ou titre), qui l'a publié, le motif.
  Deux décisions :
  - « Masquer » (non conforme) : le contenu disparaît ; un événement est annulé. Demande une confirmation.
  - « Laisser en ligne » (conforme) : le signalement est rejeté.
*/
function Signalements() {
  const [vue, setVue] = useState('ouvert') // 'ouvert' (à traiter) ou 'traite' (historique)
  const [signalements, setSignalements] = useState(null)
  const [erreur, setErreur] = useState(null)
  const [message, setMessage] = useState(null)
  const [aMasquer, setAMasquer] = useState(null)
  const [enCours, setEnCours] = useState(null) // l'id du signalement en cours de traitement

  useEffect(() => {
    api.get('/admin/signalements', { params: { statut: vue } })
      .then((reponse) => setSignalements(reponse.data))
      .catch((e) => setErreur(messageGeneral(e)))
  }, [vue])

  // Changer de vue vide la liste : le squelette s'affiche pendant le chargement de l'autre vue
  function changerVue(cle) {
    if (cle === vue) return
    setSignalements(null)
    setMessage(null)
    setVue(cle)
  }

  async function traiter(signalement, decision) {
    setEnCours(signalement.id)
    setErreur(null)
    try {
      const reponse = await api.post(`/admin/signalements/${signalement.id}/traiter`, { decision })
      setMessage(reponse.data.message)
      // Le serveur ferme aussi les autres signalements du même contenu : on les retire de la liste
      const memeContenu = (s) => s.cible.type === signalement.cible.type && s.cible.apercu === signalement.cible.apercu
      setSignalements((avant) => avant.filter((s) => !memeContenu(s)))
    } catch (e) {
      setErreur(messageGeneral(e))
    }
    setEnCours(null)
    setAMasquer(null)
  }

  return (
    <div>
      <div className="flex w-fit gap-1 rounded-xl bg-encre/5 p-1" role="group" aria-label="Signalements à afficher">
        {[['ouvert', 'À traiter'], ['traite', 'Déjà traités']].map(([cle, libelle]) => (
          <button key={cle} type="button" aria-pressed={vue === cle} onClick={() => changerVue(cle)}
            className={`h-10 cursor-pointer rounded-lg px-4 text-sm font-medium ${vue === cle ? 'bg-creme shadow-sm' : 'text-encre/60 hover:text-encre'}`}>
            {libelle}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {message && <Alerte type="succes">{message}</Alerte>}
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
      </div>

      {!signalements && !erreur && <div className="mt-4"><SqueletteListeAdmin /></div>}

      {signalements?.length === 0 && (
        <div className="mt-4 rounded-3xl bg-creme p-8 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-menthe-pale text-menthe"><ShieldCheck size={24} aria-hidden="true" /></span>
          <p className="mt-4 font-titre text-xl">{vue === 'ouvert' ? 'Rien à traiter' : 'Aucun signalement traité'}</p>
          <p className="mt-1 text-sm text-encre/60">
            {vue === 'ouvert' ? 'Les contenus signalés par les participants apparaîtront ici.' : 'Vos décisions apparaîtront ici.'}
          </p>
        </div>
      )}

      <ul className="mt-4 space-y-3">
        {signalements?.map((signalement) => {
          const { cible } = signalement
          return (
            <li key={signalement.id} className="rounded-3xl bg-creme p-5">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="rounded-full bg-encre px-3 py-1 text-xs font-medium capitalize text-creme">{cible.type}</span>
                {cible.publie_par && <span className="text-encre/60">publié par {cible.publie_par.prenom} {cible.publie_par.nom}</span>}
                {signalement.statut !== 'ouvert' && (
                  <span className={`ml-auto rounded-full px-3 py-1 text-xs font-medium ${LIBELLES_STATUT[signalement.statut].couleur}`}>
                    {LIBELLES_STATUT[signalement.statut].texte}
                    {signalement.moderateur && ` par ${signalement.moderateur}`}
                  </span>
                )}
              </div>

              {/* Le contenu visé : la photo, ou le texte entre guillemets */}
              <div className="mt-3">
                {cible.image ? (
                  <img src={cible.image} alt="Photo signalée" className="max-h-56 rounded-2xl object-cover" loading="lazy" />
                ) : cible.type === 'vidéo' ? (
                  <a href={cible.apercu} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-menthe underline">Ouvrir la vidéo</a>
                ) : (
                  <blockquote className="whitespace-pre-line text-pretty border-l-4 border-encre/15 pl-4 text-encre/80">{cible.apercu}</blockquote>
                )}
              </div>

              <p className="mt-3 flex items-start gap-2 rounded-2xl bg-grenade/5 p-3 text-sm">
                <Flag size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-grenade" />
                <span>
                  <span className="font-medium">« {signalement.motif} »</span>
                  <span className="block text-encre/60">
                    Signalé par {signalement.signale_par.prenom} {signalement.signale_par.nom}, {ilYa(signalement.date)}
                  </span>
                </span>
              </p>

              {signalement.statut === 'ouvert' && (
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <button type="button" onClick={() => setAMasquer(signalement)}
                    className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-grenade px-4 text-sm font-medium text-creme hover:bg-grenade/90">
                    <EyeOff size={16} aria-hidden="true" /> {cible.type === 'événement' ? 'Retirer l\'événement' : 'Masquer le contenu'}
                  </button>
                  <button type="button" onClick={() => traiter(signalement, 'rejeter')} disabled={enCours === signalement.id}
                    className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-encre/10 px-4 text-sm font-medium hover:border-encre/30 disabled:opacity-60">
                    Laisser en ligne
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      <FenetreConfirmation
        ouverte={!!aMasquer}
        titre={aMasquer?.cible.type === 'événement' ? 'Retirer cet événement ?' : 'Masquer ce contenu ?'}
        texte={aMasquer?.cible.type === 'événement'
          ? 'L\'événement est annulé et les invités le voient comme annulé. L\'action est inscrite au journal.'
          : 'Plus personne ne le verra dans l\'événement. L\'action est inscrite au journal.'}
        libelle={aMasquer?.cible.type === 'événement' ? 'Retirer' : 'Masquer'} Icone={EyeOff}
        enCours={enCours === aMasquer?.id}
        onConfirmer={() => traiter(aMasquer, 'masquer')} onAnnuler={() => setAMasquer(null)} />
    </div>
  )
}

export default Signalements
