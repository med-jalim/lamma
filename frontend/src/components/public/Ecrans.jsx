import { ArrowDown, Bell, Check, Mail, MapPin } from 'lucide-react'
import { photos, urlPhoto } from '../../utils/photos'

/*
  Petites reproductions des écrans de Lamma, pour les pages Fonctionnalités et Accueil.
  Ce ne sont pas des captures : du HTML simple qui reprend les couleurs et les libellés de l'application.
  Les noms et adresses sont inventés pour l'exemple.
*/

// Le cadre d'un téléphone autour d'un écran
export function Telephone({ children, className = '' }) {
  return (
    <div className={`mx-auto w-full max-w-[19rem] rounded-[2.75rem] border-[10px] border-encre bg-menthe-pale p-4 shadow-2xl shadow-encre/25 ${className}`}>
      <div className="mx-auto mb-4 h-1.5 w-16 rounded-full bg-encre/15" />
      <div className="min-h-[24rem] space-y-3 text-sm">{children}</div>
    </div>
  )
}

function Carte({ children, className = '' }) {
  return <div className={`rounded-2xl bg-creme p-3.5 ${className}`}>{children}</div>
}

function Etiquette({ children }) {
  return <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-menthe">{children}</p>
}

// 1. Inviter plusieurs adresses d'un coup
export function EcranInvitations() {
  return (
    <>
      <Etiquette>Inviter</Etiquette>
      <Carte className="space-y-1 font-mono text-xs text-encre/70">
        <p>amina@exemple.ma</p>
        <p>karim@exemple.ma, nadia@exemple.ma</p>
        <p>youssef@exemple.ma</p>
      </Carte>
      <p className="text-xs font-medium text-menthe">4 adresses prêtes</p>
      <div className="rounded-xl bg-orange py-3 text-center font-medium">Envoyer les invitations</div>
      <p className="rounded-xl bg-menthe-pale p-3 text-center text-xs ring-1 ring-menthe/30">4 invitations envoyées.</p>
    </>
  )
}

// 2. Les réponses en direct
export function EcranReponses() {
  const lignes = [['Vient', 12, 'bg-menthe', 'w-full'], ['Peut-être', 3, 'bg-orange', 'w-1/4'], ['Ne vient pas', 2, 'bg-encre/30', 'w-1/6'], ['Sans réponse', 4, 'bg-encre/10', 'w-1/3']]
  return (
    <>
      <Etiquette>Réponses</Etiquette>
      <Carte className="space-y-3">
        {lignes.map(([libelle, nombre, couleur, largeur]) => (
          <div key={libelle}>
            <div className="flex justify-between text-xs"><span>{libelle}</span><span className="font-medium tabular-nums">{nombre}</span></div>
            <div className="mt-1 h-2 rounded-full bg-encre/5"><div className={`h-2 rounded-full ${couleur} ${largeur}`} /></div>
          </div>
        ))}
      </Carte>
      <Carte className="flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-orange font-medium">K</span>
        <p className="flex-1 text-xs"><strong>Karim</strong> vient, avec 1 accompagnant</p>
        <span className="rounded-full bg-menthe px-2 py-0.5 text-[10px] text-creme">Vient</span>
      </Carte>
    </>
  )
}

// 3. La liste d'attente
export function EcranAttente() {
  return (
    <>
      <Etiquette>Complet · 20 places sur 20</Etiquette>
      <Carte className="flex items-center justify-between">
        <span>Nadia</span><span className="rounded-full bg-grenade/10 px-2 py-0.5 text-[10px] text-grenade">Liste d'attente</span>
      </Carte>
      <p className="flex items-center justify-center gap-2 text-xs text-encre/60"><ArrowDown size={14} /> Karim ne vient plus</p>
      <Carte className="flex items-center justify-between ring-2 ring-menthe">
        <span>Nadia</span><span className="rounded-full bg-menthe px-2 py-0.5 text-[10px] text-creme">Vient</span>
      </Carte>
      <Carte className="flex gap-3">
        <Mail size={18} className="shrink-0 text-orange" />
        <p className="text-xs"><strong>Une place s'est libérée</strong><br />Nadia est prévenue par e-mail.</p>
      </Carte>
    </>
  )
}

// 4. Le rappel envoyé aux invités
export function EcranRappel() {
  return (
    <>
      <Etiquette>Boîte de réception</Etiquette>
      <Carte className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-encre/60"><Bell size={14} className="text-orange" /> Lamma · dans 2 jours</div>
        <p className="font-titre text-xl leading-tight">Vous venez ? Couscous du vendredi</p>
        <p className="text-xs text-encre/70">Vous n'avez pas encore répondu. Un clic suffit :</p>
        <div className="grid gap-1.5 text-center text-xs font-medium">
          <span className="rounded-lg bg-menthe py-2 text-creme">Je viens</span>
          <span className="rounded-lg bg-orange/20 py-2">Peut-être</span>
          <span className="rounded-lg bg-encre/10 py-2">Je ne viens pas</span>
        </div>
      </Carte>
    </>
  )
}

// 5. Les tâches partagées
export function EcranTaches() {
  const taches = [['Apporter le thé', 'Youssef', true], ['Préparer la table', 'Salma', true], ['Acheter le pain', null, false], ['Apporter le dessert', null, false]]
  return (
    <>
      <Etiquette>Tâches · 2 sur 4</Etiquette>
      <div className="h-2 rounded-full bg-encre/10"><div className="h-2 w-1/2 rounded-full bg-menthe" /></div>
      {taches.map(([titre, qui, faite]) => (
        <Carte key={titre} className="flex items-center gap-3">
          <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${faite ? 'border-menthe bg-menthe text-creme' : 'border-encre/20'}`}>
            {faite && <Check size={14} strokeWidth={3} />}
          </span>
          <span className={`flex-1 ${faite ? 'text-encre/50 line-through' : ''}`}>{titre}</span>
          {qui ? <span className="text-xs text-encre/60">{qui}</span> : <span className="rounded-full bg-orange px-2 py-1 text-[10px] font-medium">Je m'en occupe</span>}
        </Carte>
      ))}
    </>
  )
}

// 6. Organiser à plusieurs
export function EcranEquipe() {
  const personnes = [['O', 'Omar', 'Organisateur', 'bg-orange'], ['S', 'Sara', 'Co-organisatrice', 'bg-menthe text-creme'], ['Y', 'Youssef', 'Co-organisateur', 'bg-encre text-creme']]
  return (
    <>
      <Etiquette>Organisateurs</Etiquette>
      {personnes.map(([lettre, nom, role, couleur]) => (
        <Carte key={nom} className="flex items-center gap-3">
          <span className={`grid h-9 w-9 place-items-center rounded-full font-medium ${couleur}`}>{lettre}</span>
          <span className="flex-1"><strong className="block">{nom}</strong><span className="text-xs text-encre/60">{role}</span></span>
        </Carte>
      ))}
      <div className="rounded-xl border-2 border-dashed border-encre/15 py-3 text-center text-xs text-encre/60">+ Ajouter un co-organisateur</div>
    </>
  )
}

// 7. Le lien partagé dans une discussion
export function EcranLien() {
  return (
    <>
      <Etiquette>Groupe « La famille »</Etiquette>
      <div className="ml-auto w-[88%] overflow-hidden rounded-2xl rounded-br-md bg-[#D9FDD3]">
        <img src={urlPhoto(photos.couscous, 480, 260)} alt="" width={480} height={260} loading="lazy" className="h-28 w-full object-cover" />
        <div className="space-y-0.5 bg-encre/5 p-2.5">
          <p className="text-xs font-medium">Couscous du vendredi · Lamma</p>
          <p className="text-[11px] text-encre/60">Omar vous invite · vendredi 27 décembre à 13:00</p>
          <p className="text-[10px] text-encre/45">uselamma.com</p>
        </div>
        <p className="p-2.5 text-xs">Répondez ici svp !</p>
      </div>
      <div className="w-[70%] rounded-2xl rounded-bl-md bg-creme p-2.5 text-xs">C'est fait, je viens avec les enfants</div>
      <Carte className="flex items-center gap-2 text-xs text-encre/70"><MapPin size={14} className="text-orange" /> Chez Mima, Salé · Voir sur la carte</Carte>
    </>
  )
}

// 8. Ce que voit un invité : répondre en un clic
export function EcranReponseInvite() {
  return (
    <>
      <div className="rounded-2xl bg-encre p-4 text-creme">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-orange">Omar vous invite</p>
        <p className="mt-2 font-titre text-2xl leading-tight">Couscous du vendredi</p>
      </div>
      {[['Je viens', true], ['Peut-être', false], ['Je ne viens pas', false]].map(([libelle, choisi]) => (
        <Carte key={libelle} className={`flex items-center gap-3 ${choisi ? 'ring-2 ring-menthe' : ''}`}>
          <span className={`h-4 w-4 rounded-full border-2 ${choisi ? 'border-menthe bg-menthe' : 'border-encre/25'}`} />
          {libelle}
        </Carte>
      ))}
      <Carte className="flex items-center justify-between text-xs"><span>Accompagnants</span><span className="font-medium">− 2 +</span></Carte>
      <div className="rounded-xl bg-orange py-3 text-center font-medium">Envoyer ma réponse</div>
    </>
  )
}
