import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Globe, Lock } from 'lucide-react'
import api from '../api/client'
import { erreursDesChamps, messageGeneral } from '../api/erreurs'
import MiseEnPageApp from '../components/MiseEnPageApp'
import IconeCategorie from '../components/IconeCategorie'
import Champ from '../components/Champ'
import Bouton from '../components/Bouton'
import Alerte from '../components/Alerte'

// Valeurs de départ d'un nouvel événement (les noms correspondent aux champs de l'API)
const formulaireVide = {
  titre: '', categorie_id: '', description: '',
  date_debut: '', date_fin: '',
  lieu_nom: '', lieu_adresse: '', lien_carte: '',
  capacite: '', max_accompagnants: 0, visibilite: 'prive', relances_actives: true,
}

// Les deux choix de visibilité (EVT-02)
const visibilites = [
  { valeur: 'prive', Icone: Lock, titre: 'Privé', texte: 'Seuls les invités voient l\'événement.' },
  { valeur: 'lien', Icone: Globe, titre: 'Sur lien', texte: 'Toute personne qui a le lien peut le voir.' },
]

// Petit titre de section numéroté : « 01 — L'essentiel »
function Section({ numero, titre, children }) {
  return (
    <fieldset className="rounded-3xl bg-creme p-6 sm:p-8">
      <legend className="sr-only">{titre}</legend>
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-menthe">{numero} — {titre}</p>
      <div className="mt-5 space-y-5">{children}</div>
    </fieldset>
  )
}

// EVT-01 et EVT-04 : la même page sert à créer (/evenements/nouveau) et à modifier (/evenements/:id/modifier)
function EvenementFormulaire() {
  const { id } = useParams() // vide en création
  const navigate = useNavigate()

  const [formulaire, setFormulaire] = useState(formulaireVide)
  const [categories, setCategories] = useState([])
  const [enCours, setEnCours] = useState(false)
  const [erreurs, setErreurs] = useState({})
  const [message, setMessage] = useState('')

  useEffect(() => {
    api.get('/categories').then((reponse) => setCategories(reponse.data))

    // En modification : on remplit le formulaire avec l'événement existant
    if (id) {
      api.get(`/evenements/${id}`).then((reponse) => {
        const evenement = reponse.data.data
        const rempli = {}
        for (const champ in formulaireVide) {
          rempli[champ] = evenement[champ] ?? '' // null devient '' pour les champs de saisie
        }
        rempli.categorie_id = evenement.categorie.id
        setFormulaire(rempli)
      })
    }
  }, [id])

  // Une seule fonction pour tous les champs ; les cases à cocher utilisent « checked »
  function modifier(evenement) {
    const { name, value, type, checked } = evenement.target
    setFormulaire({ ...formulaire, [name]: type === 'checkbox' ? checked : value })
  }

  async function envoyer(evenement) {
    evenement.preventDefault()
    setEnCours(true)
    setErreurs({})
    setMessage('')

    try {
      // Création : POST. Modification : PUT. Les champs vides ('') arrivent à null côté Laravel.
      const reponse = id
        ? await api.put(`/evenements/${id}`, formulaire)
        : await api.post('/evenements', formulaire)
      navigate(`/evenements/${reponse.data.data.id}`)
    } catch (erreur) {
      setErreurs(erreursDesChamps(erreur))
      setMessage(messageGeneral(erreur) || 'Certains champs sont à corriger.')
    } finally {
      setEnCours(false)
    }
  }

  return (
    <MiseEnPageApp>
      <div className="mx-auto max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-menthe">{id ? 'Modifier' : 'Nouvel événement'}</p>
        <h1 className="mt-2 font-titre text-5xl">{id ? 'On ajuste les détails.' : 'Qu\'est-ce qu\'on fête ?'}</h1>
        <p className="mt-3 text-encre/70">
          L'événement est enregistré en brouillon. Vous le publierez quand la date et le lieu seront prêts.
        </p>

        <form onSubmit={envoyer} noValidate className="mt-8 space-y-4">
          {message && <Alerte type="erreur">{message}</Alerte>}

          <Section numero="01" titre="L'essentiel">
            <Champ label="Titre" name="titre" placeholder="Anniversaire de Sara"
              value={formulaire.titre} onChange={modifier} erreur={erreurs.titre} required />

            {/* Catégorie : des boutons radio dessinés comme des étiquettes avec icône */}
            <div>
              <p className="mb-2 text-sm font-medium">Catégorie</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((categorie) => {
                  const choisie = String(formulaire.categorie_id) === String(categorie.id)
                  return (
                    <label key={categorie.id}
                      className={`flex cursor-pointer items-center gap-2 rounded-full border-2 px-4 py-2 text-sm transition
                        has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-orange
                        ${choisie ? 'border-encre bg-encre text-creme' : 'border-encre/10 hover:border-encre/30'}`}>
                      <input type="radio" name="categorie_id" value={categorie.id} checked={choisie} onChange={modifier} className="sr-only" />
                      <IconeCategorie nom={categorie.icone} /> {categorie.libelle}
                    </label>
                  )
                })}
              </div>
              {erreurs.categorie_id && <p className="mt-1.5 text-sm text-grenade">{erreurs.categorie_id}</p>}
            </div>

            <div>
              <label htmlFor="description" className="mb-1.5 block text-sm font-medium">Description</label>
              <textarea id="description" name="description" rows={4} placeholder="Le programme, ce qu'il faut apporter…"
                value={formulaire.description} onChange={modifier}
                className="w-full rounded-xl border-2 border-encre/10 bg-menthe-pale/40 px-4 py-3 outline-none focus:border-orange" />
            </div>
          </Section>

          <Section numero="02" titre="Quand">
            <div className="grid gap-5 sm:grid-cols-2">
              <Champ label="Début" name="date_debut" type="datetime-local"
                value={formulaire.date_debut} onChange={modifier} erreur={erreurs.date_debut} />
              <Champ label="Fin" name="date_fin" type="datetime-local"
                value={formulaire.date_fin} onChange={modifier} erreur={erreurs.date_fin} />
            </div>
          </Section>

          <Section numero="03" titre="Où">
            <Champ label="Nom du lieu" name="lieu_nom" placeholder="Chez Sara, Café Clock…"
              value={formulaire.lieu_nom} onChange={modifier} erreur={erreurs.lieu_nom} />
            <Champ label="Adresse" name="lieu_adresse" placeholder="12 rue des Orangers, Rabat"
              value={formulaire.lieu_adresse} onChange={modifier} erreur={erreurs.lieu_adresse} />
            <Champ label="Lien de la carte" name="lien_carte" type="url" placeholder="https://maps.google.com/…"
              value={formulaire.lien_carte} onChange={modifier} erreur={erreurs.lien_carte} />
          </Section>

          <Section numero="04" titre="Invités">
            <div className="grid gap-5 sm:grid-cols-2">
              <Champ label="Capacité" name="capacite" type="number" min="1" placeholder="Sans limite"
                aide="Laissez vide s'il n'y a pas de limite."
                value={formulaire.capacite} onChange={modifier} erreur={erreurs.capacite} />
              <Champ label="Accompagnants par invité" name="max_accompagnants" type="number" min="0" max="10"
                value={formulaire.max_accompagnants} onChange={modifier} erreur={erreurs.max_accompagnants} />
            </div>

            {/* Visibilité : deux grandes cartes à choisir */}
            <div className="grid gap-3 sm:grid-cols-2">
              {visibilites.map(({ valeur, Icone, titre, texte }) => (
                <label key={valeur}
                  className={`cursor-pointer rounded-2xl border-2 p-4 transition has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-orange
                    ${formulaire.visibilite === valeur ? 'border-orange bg-orange/10' : 'border-encre/10 hover:border-encre/30'}`}>
                  <input type="radio" name="visibilite" value={valeur} checked={formulaire.visibilite === valeur} onChange={modifier} className="sr-only" />
                  <Icone size={20} />
                  <p className="mt-2 font-medium">{titre}</p>
                  <p className="text-sm text-encre/60">{texte}</p>
                </label>
              ))}
            </div>

            <label className="flex cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" name="relances_actives" checked={formulaire.relances_actives} onChange={modifier}
                className="h-5 w-5 cursor-pointer accent-menthe" />
              Relancer automatiquement les invités qui n'ont pas répondu (7 et 2 jours avant)
            </label>
          </Section>

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <Bouton type="button" variante="secondaire" pleineLargeur={false} onClick={() => navigate(-1)}>Annuler</Bouton>
            <Bouton enCours={enCours} pleineLargeur={false}>{id ? 'Enregistrer' : 'Créer le brouillon'}</Bouton>
          </div>
        </form>
      </div>
    </MiseEnPageApp>
  )
}

export default EvenementFormulaire
