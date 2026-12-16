import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import api from '../api/client'
import MiseEnPageApp from '../components/MiseEnPageApp'
import { SqueletteListeEvenements } from '../components/Squelettes'
import CarteEvenement from '../components/CarteEvenement'
import ListeDeroulante from '../components/ListeDeroulante'
import { statuts } from '../utils/evenements'

// Onglets de rôle (EVT-09)
const roles = [
  { valeur: '', libelle: 'Tous' },
  { valeur: 'organisateur', libelle: "J'organise" },
  { valeur: 'invite', libelle: 'Je suis invité' },
]

// Choix de tri (les valeurs sont celles de l'API)
const tris = [
  { valeur: 'date_proche', libelle: 'Date la plus proche' },
  { valeur: 'date_lointaine', libelle: 'Date la plus lointaine' },
  { valeur: 'recent', libelle: 'Créés récemment' },
]

// EVT-09 : liste de mes événements, avec recherche, filtres et tri
function EvenementsListe() {
  const [evenements, setEvenements] = useState([])
  const [categories, setCategories] = useState([])
  const [chargement, setChargement] = useState(true)

  // Un seul objet pour tous les filtres ; ses noms correspondent aux paramètres de l'API
  const [filtres, setFiltres] = useState({ recherche: '', role: '', statut: '', categorie: '', tri: 'date_proche' })

  function changerFiltre(nom, valeur) {
    setFiltres({ ...filtres, [nom]: valeur })
  }

  function effacerFiltres() {
    setFiltres({ ...filtres, recherche: '', role: '', statut: '', categorie: '' })
  }

  // Un filtre est-il utilisé ? (le tri n'est pas un filtre)
  const filtreActif = filtres.recherche || filtres.role || filtres.statut || filtres.categorie
  // Première visite : aucun événement du tout, alors les filtres ne servent à rien
  const premiereVisite = !chargement && evenements.length === 0 && !filtreActif

  // Les catégories, une seule fois au chargement
  useEffect(() => {
    api.get('/categories').then((reponse) => setCategories(reponse.data))
  }, [])

  // La liste, à chaque changement de filtre (axios transforme params en « ?statut=...&tri=... »)
  useEffect(() => {
    api.get('/evenements', { params: filtres })
      .then((reponse) => setEvenements(reponse.data.data))
      .finally(() => setChargement(false))
  }, [filtres])

  return (
    <MiseEnPageApp>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-menthe">Événements</p>
          <h1 className="mt-2 font-titre text-5xl">Vos moments.</h1>
        </div>
        {/* À la première visite, le bouton est dans le cadre vide plus bas (un seul bouton principal) */}
        {!premiereVisite && (
          <Link
            to="/evenements/nouveau"
            className="flex h-12 items-center gap-2 rounded-xl bg-orange px-5 font-medium transition hover:bg-orange-fonce"
          >
            <Plus size={20} /> Créer un événement
          </Link>
        )}
      </div>

      {/* Barre de filtres (cachée tant qu'il n'y a aucun événement) */}
      <div className={`mt-8 flex flex-wrap items-center gap-3 ${premiereVisite ? 'hidden' : ''}`}>
        <div className="flex rounded-xl bg-encre/5 p-1" role="group" aria-label="Filtrer par rôle">
          {roles.map((role) => (
            <button
              type="button"
              key={role.valeur}
              onClick={() => changerFiltre('role', role.valeur)}
              aria-pressed={filtres.role === role.valeur}
              className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition
                ${filtres.role === role.valeur ? 'bg-creme shadow-sm' : 'text-encre/60 hover:text-encre'}`}
            >
              {role.libelle}
            </button>
          ))}
        </div>

        <label className="relative min-w-40 flex-1">
          <span className="sr-only">Rechercher un événement</span>
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-encre/40" />
          <input
            type="search" placeholder="Rechercher…" value={filtres.recherche}
            onChange={(e) => changerFiltre('recherche', e.target.value)}
            className="h-11 w-full rounded-xl border-2 border-encre/10 bg-creme pl-10 pr-3 text-sm outline-none focus:border-orange"
          />
        </label>

        <div className="w-44">
          <ListeDeroulante
            label="Statut"
            valeur={filtres.statut}
            onChange={(valeur) => changerFiltre('statut', valeur)}
            options={[
              { valeur: '', libelle: 'Tous les statuts' },
              ...Object.entries(statuts).map(([valeur, { libelle }]) => ({ valeur, libelle })),
            ]}
          />
        </div>

        <div className="w-52">
          <ListeDeroulante
            label="Catégorie"
            valeur={filtres.categorie}
            onChange={(valeur) => changerFiltre('categorie', valeur)}
            options={[
              { valeur: '', libelle: 'Toutes les catégories' },
              ...categories.map((categorie) => ({ valeur: categorie.id, libelle: categorie.libelle })),
            ]}
          />
        </div>

        <div className="w-52">
          <ListeDeroulante label="Trier" valeur={filtres.tri} onChange={(valeur) => changerFiltre('tri', valeur)} options={tris} />
        </div>
      </div>

      {/* Première visite : on invite à créer le premier événement */}
      {premiereVisite && (
        <div className="mt-10 rounded-3xl border-2 border-dashed border-encre/15 p-12 text-center">
          <p className="font-titre text-3xl">Rien pour l'instant.</p>
          <p className="mt-2 text-encre/60">Créez votre premier événement, puis invitez vos proches.</p>
          <Link to="/evenements/nouveau"
            className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-orange px-5 font-medium transition hover:bg-orange-fonce">
            <Plus size={20} /> Créer mon premier événement
          </Link>
        </div>
      )}

      {/* Filtres sans résultat : on propose de les effacer */}
      {!chargement && evenements.length === 0 && filtreActif && (
        <div className="mt-10 rounded-3xl border-2 border-dashed border-encre/15 p-12 text-center">
          <p className="font-titre text-3xl">Aucun événement ne correspond.</p>
          <button type="button" onClick={effacerFiltres}
            className="mt-4 cursor-pointer font-medium text-menthe underline-offset-4 hover:underline">
            Effacer les filtres
          </button>
        </div>
      )}

      {/* Premier chargement : des cartes grises à la place des vraies */}
      {chargement && <SqueletteListeEvenements />}

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {evenements.map((evenement) => <CarteEvenement key={evenement.id} evenement={evenement} />)}
      </div>
    </MiseEnPageApp>
  )
}

export default EvenementsListe
