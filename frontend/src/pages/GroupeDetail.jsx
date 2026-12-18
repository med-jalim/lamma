import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Camera, Check, Copy, LogOut, Pencil, RefreshCw, Shield, ShieldOff, UserPlus, X } from 'lucide-react'
import api from '../api/client'
import { erreursDesChamps, messageGeneral } from '../api/erreurs'
import MiseEnPageApp from '../components/MiseEnPageApp'
import Alerte from '../components/Alerte'
import Avatar from '../components/Avatar'
import Bouton from '../components/Bouton'
import Champ from '../components/Champ'
import Fenetre from '../components/Fenetre'
import FenetreConfirmation from '../components/FenetreConfirmation'
import FormulaireGroupe from '../components/groupe/FormulaireGroupe'
import ImageGroupe from '../components/groupe/ImageGroupe'
import { SqueletteGroupe } from '../components/Squelettes'
import { useAuth } from '../context/AuthContext'
import { reduireImage } from '../utils/fichiers'
import { pluriel } from '../utils/pluriel'

/*
  La page d'un groupe (GRP-01, GRP-02, GRP-04).
  - tout le monde : voir les membres, quitter le groupe
  - les administrateurs : modifier le groupe et son image, ajouter des membres (e-mail ou lien),
    nommer d'autres administrateurs, retirer un membre, supprimer le groupe
*/
function GroupeDetail() {
  const { id } = useParams()
  const { utilisateur } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [groupe, setGroupe] = useState(null)
  const [introuvable, setIntrouvable] = useState(false)
  const [message, setMessage] = useState(location.state?.message ?? '') // ex. « Groupe créé » en arrivant
  const [erreur, setErreur] = useState('')
  const [fenetre, setFenetre] = useState(null) // 'ajout' ou 'modifier' : la fenêtre ouverte
  const [aConfirmer, setAConfirmer] = useState(null) // { action: 'retirer', membre } ou { action: 'quitter' } ou { action: 'supprimer' }
  const [enCours, setEnCours] = useState('') // l'action en cours, pour faire tourner le bon bouton

  // Fenêtre « Ajouter un membre »
  const [email, setEmail] = useState('')
  const [erreurEmail, setErreurEmail] = useState('')
  const [lienCopie, setLienCopie] = useState(false)
  const fichierImage = useRef(null)

  useEffect(() => {
    api.get(`/groupes/${id}`)
      .then((reponse) => setGroupe(reponse.data))
      .catch(() => setIntrouvable(true))
  }, [id])

  // Après une action sur un membre, on relit le groupe pour avoir la liste à jour
  async function recharger(nouveauMessage) {
    const reponse = await api.get(`/groupes/${id}`)
    setGroupe(reponse.data)
    setMessage(nouveauMessage)
    setErreur('')
  }

  // Lance une action vers l'API, affiche son message, ou l'erreur si elle échoue
  async function agir(nom, action) {
    setEnCours(nom)
    setMessage('')
    setErreur('')
    try {
      await action()
    } catch (e) {
      setErreur(messageGeneral(e))
    } finally {
      setEnCours('')
    }
  }

  // GRP-02 : ajouter quelqu'un par son e-mail
  async function ajouterMembre(evenement) {
    evenement.preventDefault()
    setErreurEmail('')
    setEnCours('ajout')
    try {
      const reponse = await api.post(`/groupes/${id}/membres`, { email })
      setFenetre(null)
      setEmail('')
      await recharger(reponse.data.message)
    } catch (e) {
      setErreurEmail(erreursDesChamps(e).email ?? messageGeneral(e))
    } finally {
      setEnCours('')
    }
  }

  async function copierLien() {
    await navigator.clipboard.writeText(groupe.lien)
    setLienCopie(true)
    setTimeout(() => setLienCopie(false), 2000) // la coche reste 2 secondes
  }

  function nouveauLien() {
    agir('lien', async () => {
      const reponse = await api.post(`/groupes/${id}/lien`)
      setGroupe(reponse.data.groupe)
      setLienCopie(false)
    })
  }

  // GRP-02 : donner ou retirer le rôle d'administrateur
  function changerRole(membre) {
    const role = membre.role === 'admin' ? 'membre' : 'admin'
    agir(`role-${membre.id}`, async () => {
      const reponse = await api.patch(`/groupes/${id}/membres/${membre.id}`, { role })
      await recharger(reponse.data.message)
    })
  }

  // L'image est réduite à 400 × 400 dans le navigateur, puis rangée dans R2 par l'API
  function changerImage(evenement) {
    const choisi = evenement.target.files[0]
    evenement.target.value = ''
    if (!choisi) return
    agir('image', async () => {
      const formulaire = new FormData()
      formulaire.append('image', await reduireImage(choisi, 400), 'groupe.jpg')
      const reponse = await api.post(`/groupes/${id}/image`, formulaire)
      setGroupe(reponse.data.groupe)
    })
  }

  function retirerImage() {
    agir('image', async () => {
      const reponse = await api.delete(`/groupes/${id}/image`)
      setGroupe(reponse.data.groupe)
    })
  }

  // Appelée par la fenêtre de confirmation (retirer un membre, quitter, supprimer)
  function confirmer() {
    const { action, membre } = aConfirmer
    agir('confirmation', async () => {
      if (action === 'retirer') {
        const reponse = await api.delete(`/groupes/${id}/membres/${membre.id}`)
        await recharger(reponse.data.message)
      } else {
        const reponse = action === 'quitter'
          ? await api.post(`/groupes/${id}/quitter`)
          : await api.delete(`/groupes/${id}`)
        navigate('/groupes', { state: { message: reponse.data.message } })
      }
    }).finally(() => setAConfirmer(null))
  }

  if (introuvable) {
    return (
      <MiseEnPageApp>
        <div className="rounded-3xl bg-creme p-8 text-center">
          <p className="font-titre text-3xl">Groupe introuvable</p>
          <p className="mt-2 text-encre/60">Ce groupe n'existe plus, ou vous n'en faites plus partie.</p>
          <Link to="/groupes" className="mt-5 inline-block font-medium text-menthe hover:underline">Voir mes groupes</Link>
        </div>
      </MiseEnPageApp>
    )
  }

  if (!groupe) {
    return <MiseEnPageApp><SqueletteGroupe /></MiseEnPageApp>
  }

  const estAdmin = groupe.mon_role === 'admin'
  const textesConfirmation = {
    retirer: { titre: 'Retirer ce membre ?', texte: `${aConfirmer?.membre?.prenom} ne fera plus partie du groupe. Il pourra revenir avec le lien.`, libelle: 'Retirer' },
    quitter: { titre: 'Quitter le groupe ?', texte: 'Vous ne serez plus invité avec ce groupe. Pour revenir, il faudra le lien.', libelle: 'Quitter' },
    supprimer: { titre: 'Supprimer le groupe ?', texte: 'Le groupe disparaît pour tous ses membres. Les événements qui lui sont réservés deviennent privés.', libelle: 'Supprimer' },
  }

  return (
    <MiseEnPageApp>
      <Link to="/groupes" className="inline-flex items-center gap-1.5 text-sm font-medium text-encre/60 hover:text-encre">
        <ArrowLeft size={16} /> Mes groupes
      </Link>

      {/* En-tête : image, nom, description */}
      <div className="mt-6 flex flex-wrap items-center gap-5">
        <div className="relative">
          <ImageGroupe groupe={groupe} taille="size-24" className="rounded-3xl" />
          {estAdmin && (
            <button type="button" onClick={() => fichierImage.current.click()} disabled={enCours === 'image'}
              aria-label={groupe.image ? 'Changer l\'image du groupe' : 'Ajouter une image au groupe'}
              className="absolute -bottom-1 -right-1 grid size-9 cursor-pointer place-items-center rounded-full bg-orange shadow-md transition hover:bg-orange-fonce disabled:opacity-60">
              <Camera size={16} className={enCours === 'image' ? 'motion-safe:animate-pulse' : ''} />
            </button>
          )}
          <input ref={fichierImage} type="file" accept="image/jpeg,image/png,image/webp" onChange={changerImage} className="hidden" />
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="break-words font-titre text-4xl leading-tight sm:text-5xl">{groupe.nom}</h1>
          {groupe.description && <p className="mt-1 text-pretty text-encre/70">{groupe.description}</p>}
          {estAdmin && (
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <button type="button" onClick={() => setFenetre('modifier')} className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-menthe hover:underline">
                <Pencil size={14} /> Modifier
              </button>
              {groupe.image && (
                <button type="button" onClick={retirerImage} className="cursor-pointer text-encre/60 hover:text-grenade">Retirer l'image</button>
              )}
            </div>
          )}
        </div>
      </div>

      {message && <div className="mt-6"><Alerte type="succes">{message}</Alerte></div>}
      {erreur && <div className="mt-6"><Alerte type="erreur">{erreur}</Alerte></div>}

      {/* Les membres */}
      <section className="mt-10" aria-labelledby="titre-membres">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="titre-membres" className="font-titre text-3xl">{pluriel(groupe.membres.length, 'membre', 'membres')}</h2>
          {estAdmin && (
            <Bouton type="button" pleineLargeur={false} onClick={() => { setErreurEmail(''); setFenetre('ajout') }}>
              <UserPlus size={18} /> Ajouter un membre
            </Bouton>
          )}
        </div>

        <ul className="mt-4 divide-y divide-encre/10 rounded-3xl bg-creme px-4 sm:px-6">
          {groupe.membres.map((membre) => {
            const estMoi = membre.id === utilisateur.id
            return (
              <li key={membre.id} className="flex items-center gap-3 py-3">
                <Avatar utilisateur={membre} taille="size-10" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">
                    {membre.prenom} {membre.nom} {estMoi && <span className="font-normal text-encre/50">(vous)</span>}
                  </span>
                  <span className="block truncate text-sm text-encre/60">{membre.email}</span>
                </span>
                {membre.role === 'admin' && (
                  <span className="rounded-full bg-orange/15 px-2.5 py-1 text-xs font-medium text-orange-fonce">Admin</span>
                )}
                {/* Les actions d'un admin sur les autres membres */}
                {estAdmin && !estMoi && (
                  <>
                    <button type="button" onClick={() => changerRole(membre)} disabled={enCours === `role-${membre.id}`}
                      aria-label={membre.role === 'admin' ? `Retirer le rôle d'admin à ${membre.prenom}` : `Nommer ${membre.prenom} admin`}
                      title={membre.role === 'admin' ? 'Retirer le rôle d\'admin' : 'Nommer admin'}
                      className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-encre/50 hover:bg-encre/5 hover:text-encre disabled:opacity-50">
                      {membre.role === 'admin' ? <ShieldOff size={17} /> : <Shield size={17} />}
                    </button>
                    <button type="button" onClick={() => setAConfirmer({ action: 'retirer', membre })} aria-label={`Retirer ${membre.prenom} du groupe`}
                      className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-encre/50 hover:bg-grenade/10 hover:text-grenade">
                      <X size={17} />
                    </button>
                  </>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      {/* Quitter ou supprimer : en bas de page, loin des actions courantes */}
      <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-encre/10 pt-6 text-sm">
        <button type="button" onClick={() => setAConfirmer({ action: 'quitter' })}
          className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-encre/60 hover:text-grenade">
          <LogOut size={16} /> Quitter le groupe
        </button>
        {estAdmin && (
          <button type="button" onClick={() => setAConfirmer({ action: 'supprimer' })}
            className="cursor-pointer font-medium text-grenade hover:underline">
            Supprimer le groupe
          </button>
        )}
      </div>

      {/* GRP-02 : ajouter par e-mail, ou partager le lien */}
      <Fenetre ouverte={fenetre === 'ajout'} titre="Ajouter un membre" onFermer={() => setFenetre(null)}>
        <form onSubmit={ajouterMembre} noValidate className="space-y-3">
          <Champ label="Son adresse e-mail" name="email-membre" type="email" value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="sara@exemple.ma" erreur={erreurEmail}
            aide="S'il n'a pas encore de compte Lamma, il reçoit le lien du groupe par e-mail." />
          <Bouton enCours={enCours === 'ajout'}><UserPlus size={18} /> Ajouter</Bouton>
        </form>

        {groupe.lien && (
          <div className="mt-6 border-t border-encre/10 pt-5">
            <p className="text-sm font-medium">Ou partagez le lien du groupe</p>
            <p className="mt-0.5 text-sm text-encre/60">Toute personne qui l'ouvre peut rejoindre le groupe.</p>
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-encre/5 p-1.5 pl-3">
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-encre/70">{groupe.lien}</span>
              <button type="button" onClick={copierLien}
                className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-creme px-3 text-sm font-medium shadow-sm hover:bg-white">
                {lienCopie ? <><Check size={16} className="text-menthe" /> Copié</> : <><Copy size={16} /> Copier</>}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <a href={`https://wa.me/?text=${encodeURIComponent(`Rejoins le groupe « ${groupe.nom} » sur Lamma : ${groupe.lien}`)}`}
                target="_blank" rel="noopener noreferrer" className="font-medium text-menthe hover:underline">
                Envoyer sur WhatsApp
              </a>
              <button type="button" onClick={nouveauLien} disabled={enCours === 'lien'}
                className="inline-flex cursor-pointer items-center gap-1.5 text-encre/60 hover:text-encre disabled:opacity-50">
                <RefreshCw size={14} className={enCours === 'lien' ? 'motion-safe:animate-spin' : ''} /> Nouveau lien
              </button>
            </div>
          </div>
        )}
      </Fenetre>

      <Fenetre ouverte={fenetre === 'modifier'} titre="Modifier le groupe" onFermer={() => setFenetre(null)}>
        {fenetre === 'modifier' && (
          <FormulaireGroupe groupe={groupe} onAnnuler={() => setFenetre(null)}
            onEnregistre={(modifie) => { setGroupe(modifie); setFenetre(null); setMessage('Groupe modifié.') }} />
        )}
      </Fenetre>

      <FenetreConfirmation
        ouverte={aConfirmer !== null}
        titre={aConfirmer && textesConfirmation[aConfirmer.action].titre}
        texte={aConfirmer && textesConfirmation[aConfirmer.action].texte}
        libelle={aConfirmer ? textesConfirmation[aConfirmer.action].libelle : ''}
        Icone={aConfirmer?.action === 'quitter' ? LogOut : undefined}
        enCours={enCours === 'confirmation'}
        onConfirmer={confirmer}
        onAnnuler={() => setAConfirmer(null)}
      />
    </MiseEnPageApp>
  )
}

export default GroupeDetail
