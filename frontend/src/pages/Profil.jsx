import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, Download, Save, Trash2 } from 'lucide-react'
import api from '../api/client'
import { erreursDesChamps, messageGeneral } from '../api/erreurs'
import { useAuth } from '../context/AuthContext'
import MiseEnPageApp from '../components/MiseEnPageApp'
import Avatar from '../components/Avatar'
import Champ from '../components/Champ'
import ChampMotDePasse from '../components/ChampMotDePasse'
import ListeDeroulante from '../components/ListeDeroulante'
import PreferencesNotifications from '../components/profil/PreferencesNotifications'
import Bouton from '../components/Bouton'
import Alerte from '../components/Alerte'
import { reduireImage, telechargerDepuisApi } from '../utils/fichiers'

// Les fuseaux horaires proposés : le Maroc, et les pays où vivent souvent les proches
const fuseaux = [
  { valeur: 'Africa/Casablanca', libelle: 'Maroc (Casablanca)' },
  { valeur: 'Europe/Paris', libelle: 'France, Belgique (Paris)' },
  { valeur: 'Europe/Madrid', libelle: 'Espagne (Madrid)' },
  { valeur: 'Europe/London', libelle: 'Royaume-Uni (Londres)' },
  { valeur: 'America/Toronto', libelle: 'Canada (Montréal, Toronto)' },
  { valeur: 'America/New_York', libelle: 'États-Unis (New York)' },
  { valeur: 'Asia/Dubai', libelle: 'Émirats (Dubaï)' },
]

const langues = [
  { valeur: 'fr', libelle: 'Français' },
  { valeur: 'ar', libelle: 'العربية' },
  { valeur: 'en', libelle: 'English' },
]

const LONGUEUR_BIO = 300

/*
  Page « Mon profil » :
  - AUT-05 : informations et photo
  - AUT-07 : télécharger ses données
  - AUT-08 : supprimer son compte
*/
function Profil() {
  const { utilisateur, mettreAJourUtilisateur, oublierCompte } = useAuth()
  const navigate = useNavigate()

  // Le formulaire commence avec les valeurs actuelles (les champs vides deviennent '')
  const [valeurs, setValeurs] = useState({
    nom: utilisateur.nom,
    prenom: utilisateur.prenom,
    bio: utilisateur.bio ?? '',
    telephone: utilisateur.telephone ?? '',
    fuseau: utilisateur.fuseau,
    langue: utilisateur.langue,
  })
  const [erreurs, setErreurs] = useState({})
  const [message, setMessage] = useState(null) // { type, texte }
  const [enCours, setEnCours] = useState('')   // l'action en cours : 'profil', 'photo', 'export', 'suppression'
  const [erreurPhoto, setErreurPhoto] = useState('')
  const fichierPhoto = useRef(null)

  // Suppression du compte : un panneau s'ouvre et demande le mot de passe
  const [suppression, setSuppression] = useState(false)
  const [motDePasse, setMotDePasse] = useState('')
  const [erreurSuppression, setErreurSuppression] = useState('')

  // Si la personne a un fuseau qui n'est pas dans la liste, on l'ajoute pour pouvoir l'afficher
  const optionsFuseau = fuseaux.some((f) => f.valeur === valeurs.fuseau)
    ? fuseaux
    : [...fuseaux, { valeur: valeurs.fuseau, libelle: valeurs.fuseau }]

  function changer(champ, valeur) {
    setValeurs({ ...valeurs, [champ]: valeur })
  }

  // AUT-05 : enregistrer les informations
  async function enregistrer(evenement) {
    evenement.preventDefault()
    setEnCours('profil')
    setErreurs({})
    setMessage(null)
    try {
      const reponse = await api.put('/profil', valeurs)
      mettreAJourUtilisateur(reponse.data)
      setMessage({ type: 'succes', texte: 'Profil enregistré.' })
    } catch (erreur) {
      setErreurs(erreursDesChamps(erreur))
      const texte = messageGeneral(erreur)
      if (texte) setMessage({ type: 'erreur', texte })
    } finally {
      setEnCours('')
    }
  }

  // AUT-05 : la photo est réduite dans le navigateur, puis envoyée comme un fichier (FormData)
  async function changerPhoto(evenement) {
    const fichier = evenement.target.files[0]
    evenement.target.value = '' // pour pouvoir choisir à nouveau la même photo
    if (!fichier) return

    setErreurPhoto('')
    setEnCours('photo')
    try {
      const petite = await reduireImage(fichier)
      const formulaire = new FormData()
      formulaire.append('photo', petite, 'photo.jpg')
      const reponse = await api.post('/profil/photo', formulaire)
      mettreAJourUtilisateur(reponse.data)
    } catch (erreur) {
      // Une image illisible (createImageBitmap échoue) n'a pas de réponse du serveur
      setErreurPhoto(erreur.response ? (erreursDesChamps(erreur).photo ?? messageGeneral(erreur)) : 'Cette image ne peut pas être lue. Essayez une autre photo.')
    } finally {
      setEnCours('')
    }
  }

  async function retirerPhoto() {
    setEnCours('photo')
    try {
      const reponse = await api.delete('/profil/photo')
      mettreAJourUtilisateur(reponse.data)
    } finally {
      setEnCours('')
    }
  }

  // AUT-07 : télécharger un fichier avec toutes ses données
  async function exporter() {
    setEnCours('export')
    try {
      await telechargerDepuisApi('/profil/export', 'mes-donnees-lamma.json')
    } catch (erreur) {
      setMessage({ type: 'erreur', texte: messageGeneral(erreur) })
    } finally {
      setEnCours('')
    }
  }

  // AUT-08 : supprimer le compte, puis revenir à l'accueil, déconnecté
  async function supprimerCompte(evenement) {
    evenement.preventDefault()
    setEnCours('suppression')
    setErreurSuppression('')
    try {
      await api.delete('/profil', { data: { password: motDePasse } })
      oublierCompte()
      navigate('/', { replace: true })
    } catch (erreur) {
      setErreurSuppression(erreursDesChamps(erreur).password ?? messageGeneral(erreur))
      setEnCours('')
    }
  }

  return (
    <MiseEnPageApp>
      <h1 className="font-titre text-4xl sm:text-5xl">Mon profil</h1>

      <div className="mt-8 grid gap-6 lg:grid-cols-[18rem_1fr] lg:items-start">
        {/* La photo */}
        <section aria-labelledby="titre-photo" className="flex flex-col items-center rounded-3xl bg-creme p-6 text-center">
          <h2 id="titre-photo" className="sr-only">Photo de profil</h2>
          <Avatar utilisateur={utilisateur} taille="size-32" className="text-5xl" />
          <p className="mt-4 font-titre text-2xl">{utilisateur.prenom} {utilisateur.nom}</p>
          <p className="text-sm text-encre/60">{utilisateur.email}</p>

          <div className="mt-5 flex w-full flex-col gap-2">
            <Bouton type="button" variante="secondaire" enCours={enCours === 'photo'} onClick={() => fichierPhoto.current.click()}>
              <Camera size={18} /> {utilisateur.photo ? 'Changer la photo' : 'Ajouter une photo'}
            </Bouton>
            {utilisateur.photo && (
              <button type="button" onClick={retirerPhoto} className="cursor-pointer py-2 text-sm text-encre/60 underline hover:text-grenade">
                Retirer la photo
              </button>
            )}
          </div>
          <input ref={fichierPhoto} type="file" accept="image/jpeg,image/png,image/webp" onChange={changerPhoto} className="hidden" />
          {erreurPhoto && <p className="apparaitre mt-2 text-sm text-grenade">{erreurPhoto}</p>}
        </section>

        <div className="space-y-6">
          {/* Les informations */}
          <form onSubmit={enregistrer} noValidate aria-labelledby="titre-infos" className="rounded-3xl bg-creme p-6 sm:p-8">
            <h2 id="titre-infos" className="font-titre text-2xl">Mes informations</h2>
            {message && <div className="mt-4"><Alerte type={message.type}>{message.texte}</Alerte></div>}

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Champ label="Prénom" name="prenom" autoComplete="given-name" value={valeurs.prenom}
                onChange={(e) => changer('prenom', e.target.value)} erreur={erreurs.prenom} />
              <Champ label="Nom" name="nom" autoComplete="family-name" value={valeurs.nom}
                onChange={(e) => changer('nom', e.target.value)} erreur={erreurs.nom} />
            </div>

            <div className="mt-4">
              <label htmlFor="bio" className="mb-1.5 block text-sm font-medium">Quelques mots sur vous</label>
              <textarea id="bio" rows={3} maxLength={LONGUEUR_BIO} value={valeurs.bio}
                onChange={(e) => changer('bio', e.target.value)}
                placeholder="La cousine qui apporte toujours les cornes de gazelle…"
                aria-invalid={erreurs.bio ? 'true' : 'false'} aria-describedby="bio-aide"
                className={`w-full rounded-xl border-2 bg-white/60 px-4 py-3 outline-none transition-colors placeholder:text-encre/35 focus:border-orange
                  ${erreurs.bio ? 'border-grenade' : 'border-encre/10 hover:border-encre/25'}`} />
              <p id="bio-aide" className={`mt-1 text-right text-sm tabular-nums ${erreurs.bio ? 'text-grenade' : 'text-encre/50'}`}>
                {erreurs.bio ?? `${valeurs.bio.length} / ${LONGUEUR_BIO}`}
              </p>
            </div>

            <div className="mt-2">
              <Champ label="Téléphone (facultatif)" name="telephone" type="tel" autoComplete="tel" placeholder="+212 6 12 34 56 78"
                value={valeurs.telephone} onChange={(e) => changer('telephone', e.target.value)} erreur={erreurs.telephone} />
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <ListeDeroulante label="Fuseau horaire" afficherLabel valeur={valeurs.fuseau} options={optionsFuseau}
                  onChange={(valeur) => changer('fuseau', valeur)} />
                {erreurs.fuseau && <p className="mt-1.5 text-sm text-grenade">{erreurs.fuseau}</p>}
              </div>
              <div>
                <ListeDeroulante label="Langue" afficherLabel valeur={valeurs.langue} options={langues}
                  onChange={(valeur) => changer('langue', valeur)} />
                <p className="mt-1.5 text-sm text-encre/60">Lamma est en français pour l'instant.</p>
              </div>
            </div>

            <div className="mt-6">
              <Bouton enCours={enCours === 'profil'} pleineLargeur={false}><Save size={18} /> Enregistrer</Bouton>
            </div>
          </form>

          {/* AUT-06 : mes préférences de notification */}
          <PreferencesNotifications />

          {/* AUT-07 : mes données */}
          <section aria-labelledby="titre-donnees" className="rounded-3xl bg-creme p-6 sm:p-8">
            <h2 id="titre-donnees" className="font-titre text-2xl">Mes données</h2>
            <p className="mt-2 text-pretty text-encre/70">
              Téléchargez tout ce que Lamma sait de vous : votre profil, vos événements, vos réponses et vos tâches.
            </p>
            <div className="mt-4">
              <Bouton type="button" variante="secondaire" pleineLargeur={false} enCours={enCours === 'export'} onClick={exporter}>
                <Download size={18} /> Télécharger mes données
              </Bouton>
            </div>
          </section>

          {/* AUT-08 : supprimer le compte */}
          <section aria-labelledby="titre-suppression" className="rounded-3xl border-2 border-grenade/20 p-6 sm:p-8">
            <h2 id="titre-suppression" className="font-titre text-2xl">Supprimer mon compte</h2>
            <p className="mt-2 text-pretty text-encre/70">
              Votre nom, votre e-mail et votre photo sont effacés. Les événements déjà publiés restent pour vos invités,
              mais plus rien ne permet de vous reconnaître. Ce choix est définitif.
            </p>

            {!suppression ? (
              <div className="mt-4">
                <Bouton type="button" variante="danger" pleineLargeur={false} onClick={() => setSuppression(true)}>
                  <Trash2 size={18} /> Supprimer mon compte
                </Bouton>
              </div>
            ) : (
              <form onSubmit={supprimerCompte} noValidate className="apparaitre mt-4 max-w-md space-y-3">
                <ChampMotDePasse label="Votre mot de passe, pour confirmer" name="password-suppression" autoComplete="current-password"
                  value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} erreur={erreurSuppression} />
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Bouton variante="danger" pleineLargeur={false} enCours={enCours === 'suppression'}>Supprimer définitivement</Bouton>
                  <Bouton type="button" variante="secondaire" pleineLargeur={false} onClick={() => { setSuppression(false); setMotDePasse(''); setErreurSuppression('') }}>
                    Garder mon compte
                  </Bouton>
                </div>
              </form>
            )}
          </section>
        </div>
      </div>
    </MiseEnPageApp>
  )
}

export default Profil
