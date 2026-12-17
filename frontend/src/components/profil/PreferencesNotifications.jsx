import { useEffect, useState } from 'react'
import { Lock } from 'lucide-react'
import api from '../../api/client'
import { messageGeneral } from '../../api/erreurs'
import Alerte from '../Alerte'
import { SqueletteFormulaire } from '../Squelettes'

/*
  Un petit interrupteur (même dessin que Interrupteur, en plus compact) pour un canal.
  verrouille : l'e-mail est essentiel, on ne peut pas le couper (il reste allumé, avec un cadenas)
  sujet : le type de notification, lu par les lecteurs d'écran (« E-mail : Un événement annulé »)
*/
function PetitInterrupteur({ actif, onChange, libelle, sujet, verrouille = false }) {
  return (
    <button type="button" role="switch" aria-checked={actif} disabled={verrouille} onClick={() => onChange(!actif)}
      aria-label={`${libelle} : ${sujet}${verrouille ? ' (toujours envoyé)' : ''}`}
      className="flex min-h-11 w-32 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-2 text-sm text-encre/70 hover:bg-encre/5 disabled:cursor-not-allowed disabled:hover:bg-transparent">
      <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors duration-200 ${actif ? 'bg-menthe' : 'bg-encre/15'} ${verrouille ? 'opacity-50' : ''}`}>
        <span className={`absolute left-1 top-1 size-4 rounded-full bg-creme shadow transition-transform duration-200 ${actif ? 'translate-x-4' : ''}`} />
      </span>
      {libelle}
      {verrouille && <Lock size={13} aria-hidden="true" />}
    </button>
  )
}

/*
  AUT-06 : les préférences de notification, par type et par canal (application ou e-mail).
  Chaque interrupteur enregistre tout de suite (pas de bouton « Enregistrer »).
  Les e-mails essentiels (invitation, annulation...) restent toujours envoyés.
*/
function PreferencesNotifications() {
  const [types, setTypes] = useState(null)
  const [erreur, setErreur] = useState(null)

  // Arrivé par le lien « /profil#notifications » (page Notifications, e-mail de désinscription) : on descend jusqu'ici
  useEffect(() => {
    if (window.location.hash === '#notifications') {
      document.getElementById('notifications').scrollIntoView()
    }
  }, [])

  useEffect(() => {
    api.get('/preferences-notifications')
      .then((reponse) => setTypes(reponse.data))
      .catch((e) => setErreur(messageGeneral(e)))
  }, [])

  async function changer(type, canal, valeur) {
    const nouveau = { ...type, [canal]: valeur }
    // On affiche le changement tout de suite ; si le serveur refuse, on remet l'ancienne valeur
    setTypes((avant) => avant.map((t) => (t.code === type.code ? nouveau : t)))
    setErreur(null)
    try {
      await api.put(`/preferences-notifications/${type.code}`, { par_email: nouveau.par_email, dans_app: nouveau.dans_app })
    } catch (e) {
      setTypes((avant) => avant.map((t) => (t.code === type.code ? type : t)))
      setErreur(messageGeneral(e))
    }
  }

  return (
    <section id="notifications" aria-labelledby="titre-notifications" className="scroll-mt-24 rounded-3xl bg-creme p-6 sm:p-8">
      <h2 id="titre-notifications" className="font-titre text-2xl">Mes notifications</h2>
      <p className="mt-2 text-pretty text-encre/70">
        Choisissez, pour chaque sujet, si vous voulez le voir dans Lamma, recevoir un e-mail, ou les deux.
      </p>

      {erreur && <div className="mt-4"><Alerte type="erreur">{erreur}</Alerte></div>}
      {!types && !erreur && <div className="mt-4"><SqueletteFormulaire champs={4} /></div>}

      {types && (
        <ul className="mt-4 divide-y divide-encre/10">
          {types.map((type) => (
            // Deux colonnes fixes (Lamma, E-mail) à droite : les interrupteurs restent alignés d'une ligne à l'autre
            <li key={type.code} className="grid gap-x-4 gap-y-1 py-3 sm:grid-cols-[1fr_auto] sm:items-center">
              <span className="min-w-0 text-pretty font-medium">{type.libelle}</span>
              <span className="flex items-center gap-1">
                <PetitInterrupteur libelle="Lamma" sujet={type.libelle} actif={type.dans_app} onChange={(valeur) => changer(type, 'dans_app', valeur)} />
                {type.avec_email
                  ? <PetitInterrupteur libelle="E-mail" sujet={type.libelle} actif={type.par_email} verrouille={type.essentiel} onChange={(valeur) => changer(type, 'par_email', valeur)} />
                  : <span className="w-32 px-2 text-sm text-encre/40">Pas d'e-mail</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 flex items-center gap-1.5 text-sm text-encre/50">
        <Lock size={13} aria-hidden="true" /> Toujours envoyé : ces e-mails vous évitent de manquer un changement important.
      </p>
    </section>
  )
}

export default PreferencesNotifications
