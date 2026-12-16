import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CalendarDays, CalendarPlus, ExternalLink, MapPin } from 'lucide-react'
import api from '../api/client'
import Logo from '../components/Logo'
import Alerte from '../components/Alerte'
import Seo from '../components/Seo'
import { SqueletteEvenementSombre } from '../components/Squelettes'
import { dateLongue } from '../utils/dates'

// EVT-08 : page publique d'un événement, ouverte sans compte avec le lien secret (/e/:jeton)
function PagePublique() {
  const { jeton } = useParams()
  const [evenement, setEvenement] = useState(null)
  const [introuvable, setIntrouvable] = useState(false)

  useEffect(() => {
    api.get(`/public/evenements/${jeton}`)
      .then((reponse) => setEvenement(reponse.data))
      .catch(() => setIntrouvable(true))
  }, [jeton])

  return (
    <div className="min-h-screen p-3">
      {/* Lien secret : le titre de l'onglet, mais pas dans Google (l'aperçu WhatsApp est fait par api/apercu.js) */}
      <Seo titre={evenement?.titre ?? 'Événement'} chemin={`/e/${jeton}`} prive />
      <div className="mx-auto max-w-3xl overflow-hidden rounded-[2rem] bg-encre text-creme">
        {/* EVT-01 : l'image de couverture choisie par l'organisateur */}
        {evenement?.couverture && <img src={evenement.couverture} alt="" className="aspect-[5/2] w-full object-cover" />}
        <div className="p-8 sm:p-12">
          <Logo forme="horizontal" className="h-7 brightness-0 invert" />

          {introuvable && <p className="mt-16 font-titre text-4xl">Ce lien n'existe pas ou n'est plus actif.</p>}
          {!evenement && !introuvable && <SqueletteEvenementSombre />}

          {evenement && (
            <div className="apparaitre mt-16">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-orange">
                {evenement.organisateur} vous invite · {evenement.categorie.libelle}
              </p>
              <h1 className="mt-4 font-titre text-5xl leading-tight sm:text-7xl">{evenement.titre}</h1>

              {evenement.statut === 'annule' && (
                <div className="mt-6 text-encre"><Alerte type="erreur">Événement annulé : {evenement.motif_annulation}</Alerte></div>
              )}

              <div className="mt-10 space-y-4 text-lg">
                <p className="flex items-start gap-3">
                  <CalendarDays className="mt-1 shrink-0 text-orange" />
                  <span>
                    {dateLongue(evenement.date_debut)}
                    {/* EVT-11 : un simple lien suffit ici, le jeton de l'adresse remplace la connexion */}
                    {evenement.date_debut && (
                      <a href={`${import.meta.env.VITE_API_URL}/public/evenements/${jeton}/ics`}
                        className="mt-1 flex w-fit items-center gap-1 text-base text-orange hover:underline">
                        <CalendarPlus size={15} /> Ajouter à mon agenda
                      </a>
                    )}
                  </span>
                </p>
                <p className="flex items-start gap-3">
                  <MapPin className="mt-1 shrink-0 text-orange" />
                  <span>
                    {evenement.lieu_nom}
                    {evenement.lieu_adresse && <span className="block text-base text-creme/60">{evenement.lieu_adresse}</span>}
                    {evenement.lien_carte && (
                      <a href={evenement.lien_carte} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-base text-orange hover:underline">
                        Voir sur la carte <ExternalLink size={14} />
                      </a>
                    )}
                  </span>
                </p>
              </div>

              {evenement.description && <p className="mt-10 whitespace-pre-line leading-relaxed text-creme/80">{evenement.description}</p>}
            </div>
          )}
        </div>
      </div>

      {/* Les invités découvrent Lamma */}
      <p className="mx-auto mt-6 max-w-3xl px-2 text-center text-sm text-encre/60">
        Organisé avec Lamma.{' '}
        <Link to="/" className="font-medium text-menthe hover:underline">Organisez le vôtre, c'est gratuit</Link>
      </p>
    </div>
  )
}

export default PagePublique
