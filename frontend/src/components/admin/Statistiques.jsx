import { useEffect, useState } from 'react'
import { CalendarDays, Flag, HardDrive, Mail, UserPlus } from 'lucide-react'
import api from '../../api/client'
import { messageGeneral } from '../../api/erreurs'
import Alerte from '../Alerte'
import { SqueletteStatistiques } from '../Squelettes'
import { STATUTS_EVENEMENT, tailleLisible } from '../../utils/admin'
import { pluriel } from '../../utils/pluriel'

/*
  ADM-03 : la vue d'ensemble de la plateforme.
  Quatre chiffres (inscriptions, événements, stockage, e-mails), puis les inscriptions
  des 8 dernières semaines en petit graphique en barres.
  onVoirSignalements : ouvre l'onglet des signalements quand il y en a à traiter.
*/
function Statistiques({ onVoirSignalements }) {
  const [chiffres, setChiffres] = useState(null)
  const [erreur, setErreur] = useState(null)

  useEffect(() => {
    api.get('/admin/statistiques')
      .then((reponse) => setChiffres(reponse.data))
      .catch((e) => setErreur(messageGeneral(e)))
  }, [])

  if (erreur) return <Alerte type="erreur">{erreur}</Alerte>
  if (!chiffres) return <SqueletteStatistiques />

  const { inscriptions, evenements, stockage, emails } = chiffres
  const cartes = [
    { titre: 'Comptes', valeur: inscriptions.total, detail: `+${inscriptions.trente_jours} en 30 jours · ${inscriptions.suspendus} suspendu${inscriptions.suspendus > 1 ? 's' : ''}`, Icone: UserPlus },
    { titre: 'Événements', valeur: evenements.total, detail: `${evenements.par_statut.publie ?? 0} publiés en ce moment`, Icone: CalendarDays },
    { titre: 'Stockage', valeur: tailleLisible(stockage.octets), detail: pluriel(stockage.fichiers, 'photo ou vidéo', 'photos et vidéos'), Icone: HardDrive },
    { titre: 'E-mails envoyés', valeur: emails.total, detail: `${emails.trente_jours} en 30 jours`, Icone: Mail },
  ]
  // La barre la plus haute prend toute la hauteur ; Math.max(1, …) évite de diviser par zéro
  const plusHaut = Math.max(1, ...inscriptions.par_semaine.map((s) => s.inscriptions))

  return (
    <div className="space-y-6">
      {chiffres.signalements_ouverts > 0 && (
        <button type="button" onClick={onVoirSignalements}
          className="flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-grenade/10 p-4 text-left text-grenade hover:bg-grenade/15">
          <Flag size={20} aria-hidden="true" />
          <span className="flex-1 font-medium">
            {pluriel(chiffres.signalements_ouverts, 'signalement attend', 'signalements attendent')} votre décision
          </span>
          <span className="text-sm underline">Traiter</span>
        </button>
      )}

      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cartes.map(({ titre, valeur, detail, Icone }) => (
          <div key={titre} className="rounded-3xl bg-creme p-5">
            <dt className="flex items-center gap-2 text-sm text-encre/60"><Icone size={16} aria-hidden="true" /> {titre}</dt>
            <dd className="mt-2 font-titre text-3xl tabular-nums">{valeur}</dd>
            <dd className="mt-1 text-sm text-encre/60">{detail}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-3xl bg-creme p-5">
          <h2 className="font-titre text-xl">Inscriptions par semaine</h2>
          {/* Chaque barre a sa hauteur en % de la plus haute ; le nombre exact est écrit au-dessus */}
          <ol className="mt-4 flex h-44 items-end gap-2">
            {inscriptions.par_semaine.map((semaine) => (
              <li key={semaine.semaine} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs font-medium tabular-nums">{semaine.inscriptions}</span>
                <span className="w-full max-w-10 rounded-t-lg bg-orange" style={{ height: `${(semaine.inscriptions / plusHaut) * 100}%`, minHeight: '4px' }} />
                <span className="text-xs text-encre/50">
                  {new Date(semaine.semaine).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-3xl bg-creme p-5">
          <h2 className="font-titre text-xl">Événements par statut</h2>
          <ul className="mt-3 divide-y divide-encre/10">
            {STATUTS_EVENEMENT.map(({ cle, libelle }) => (
              <li key={cle} className="flex justify-between py-2 text-sm">
                <span className="text-encre/70">{libelle}</span>
                <span className="font-medium tabular-nums">{evenements.par_statut[cle] ?? 0}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

export default Statistiques
