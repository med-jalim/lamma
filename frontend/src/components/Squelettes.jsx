/*
  Squelettes de chargement (« skeleton loading »).
  Pendant que les données arrivent, on dessine des blocs gris à la forme du vrai contenu :
  la personne voit tout de suite à quoi ressemblera la page, et rien ne « saute » quand le contenu arrive.

  - Bloc : un rectangle gris qui pulse doucement (motion-safe : pas d'animation si l'utilisateur
    a demandé moins de mouvement dans son système).
  - ZoneChargement : entoure un squelette ; un lecteur d'écran annonce « Chargement… »
    au lieu de lire des blocs vides.
  - Les autres composants assemblent des blocs pour imiter un écran précis.
*/

// sombre : pour les pages sur fond foncé (invitation, page publique)
export function Bloc({ className = '', sombre = false }) {
  return <span className={`block rounded-xl motion-safe:animate-pulse ${sombre ? 'bg-creme/10' : 'bg-encre/10'} ${className}`} />
}

export function ZoneChargement({ libelle = 'Chargement…', className = '', children }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{libelle}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  )
}

// Une carte de la liste « Mes événements » (même forme que CarteEvenement)
export function SqueletteCarteEvenement() {
  return (
    <div className="flex gap-5 rounded-3xl bg-creme p-5">
      <Bloc className="h-20 w-16 shrink-0 rounded-2xl" />
      <div className="flex-1 space-y-3 pt-1">
        <div className="flex justify-between gap-3">
          <Bloc className="h-3 w-24" />
          <Bloc className="h-5 w-16 rounded-full" />
        </div>
        <Bloc className="h-6 w-3/4" />
        <Bloc className="h-3 w-1/2" />
      </div>
    </div>
  )
}

export function SqueletteListeEvenements() {
  return (
    <ZoneChargement libelle="Chargement des événements…" className="mt-8 grid gap-4 md:grid-cols-2">
      {[1, 2, 3, 4].map((n) => <SqueletteCarteEvenement key={n} />)}
    </ZoneChargement>
  )
}

// Les compteurs et la liste des invités
export function SqueletteInvites() {
  return (
    <ZoneChargement libelle="Chargement des invités…">
      <div className="flex items-center justify-between">
        <Bloc className="h-9 w-32" />
        <Bloc className="h-12 w-48" />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
        {[1, 2, 3, 4, 5].map((n) => <Bloc key={n} className="h-20 rounded-2xl" />)}
      </div>
      <div className="mt-6 space-y-4 rounded-3xl bg-creme p-6">
        {[1, 2, 3].map((n) => (
          <div key={n} className="flex items-center gap-3">
            <Bloc className="h-4 flex-1" />
            <Bloc className="h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </ZoneChargement>
  )
}

// Le titre, la barre de progression et quelques cartes de tâches
function ContenuTaches() {
  return (
    <div>
      <Bloc className="h-9 w-32" />
      <Bloc className="mt-2 h-3 w-40" />
      <Bloc className="mt-4 h-2 w-full rounded-full" />
      <div className="mt-6 flex gap-2">
        <Bloc className="h-12 w-40" />
        <Bloc className="h-12 w-44" />
      </div>
      <div className="mt-6 space-y-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="flex gap-4 rounded-3xl bg-creme p-5">
            <Bloc className="size-6 shrink-0 rounded-full" />
            <div className="flex-1 space-y-3">
              <Bloc className="h-4 w-1/2" />
              <div className="flex gap-2">
                <Bloc className="h-5 w-16 rounded-full" />
                <Bloc className="h-5 w-24 rounded-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function SqueletteTaches() {
  return (
    <ZoneChargement libelle="Chargement des tâches…">
      <ContenuTaches />
    </ZoneChargement>
  )
}

// L'aperçu d'un événement : la bande « À faire », puis une tuile (téléphone) ou une carte (ordinateur) par section
function ContenuApercu() {
  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-3xl bg-creme p-6">
        <Bloc className="h-4 w-5/6" />
        <Bloc className="h-4 w-2/3" />
      </div>
      <Bloc className="h-44 w-full rounded-3xl" />
      <div className="grid grid-cols-2 gap-3 lg:gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="space-y-3 rounded-3xl bg-creme p-4 lg:p-6">
            <Bloc className="h-5 w-24 max-w-full" />
            <Bloc className="h-7 w-16 lg:h-24 lg:w-full" />
            <Bloc className="h-3 w-20" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function SqueletteApercu() {
  return (
    <ZoneChargement libelle="Chargement de l'aperçu…">
      <ContenuApercu />
    </ZoneChargement>
  )
}

// La page d'un événement : la fiche (photo, titre, date, lieu, boutons, menu) à côté de l'aperçu
export function SqueletteDetailEvenement() {
  return (
    <ZoneChargement libelle="Chargement de l'événement…">
      <Bloc className="h-4 w-36" />
      <div className="mt-5 grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:gap-5">
        <div className="overflow-hidden rounded-3xl bg-creme">
          <Bloc className="h-32 w-full rounded-none lg:h-44" />
          <div className="space-y-4 p-5">
            <Bloc className="h-8 w-3/4" />
            <Bloc className="h-5 w-2/3" />
            <Bloc className="h-5 w-1/2" />
            <Bloc className="h-12 w-full" />
          </div>
          <div className="hidden space-y-5 border-t border-encre/10 p-6 lg:block">
            {[1, 2, 3, 4, 5, 6].map((n) => <Bloc key={n} className="h-6 w-full" />)}
          </div>
        </div>
        <ContenuApercu />
      </div>
    </ZoneChargement>
  )
}

// Les champs d'un formulaire (étiquette + champ), par exemple pendant qu'on charge l'événement à modifier
export function SqueletteFormulaire({ champs = 3 }) {
  return (
    <ZoneChargement libelle="Chargement du formulaire…" className="space-y-6">
      <Bloc className="h-9 w-1/2" />
      {Array.from({ length: champs }, (_, n) => (
        <div key={n} className="space-y-2">
          <Bloc className="h-3 w-24" />
          <Bloc className="h-12 w-full" />
        </div>
      ))}
    </ZoneChargement>
  )
}

// Les étiquettes de catégories (formulaire d'événement)
export function SqueletteCategories() {
  return (
    <ZoneChargement libelle="Chargement des catégories…" className="flex flex-wrap gap-2">
      {['w-28', 'w-36', 'w-24', 'w-32', 'w-28', 'w-20'].map((largeur, n) => (
        <Bloc key={n} className={`h-10 rounded-full ${largeur}`} />
      ))}
    </ZoneChargement>
  )
}

// Le haut d'une page d'invitation ou d'une page publique (fond sombre)
export function SqueletteEvenementSombre() {
  return (
    <ZoneChargement libelle="Chargement de l'invitation…">
      <Bloc sombre className="h-3 w-52" />
      <Bloc sombre className="mt-5 h-12 w-3/4" />
      <Bloc sombre className="mt-3 h-12 w-1/2" />
      <div className="mt-8 space-y-4">
        <Bloc sombre className="h-5 w-2/3" />
        <Bloc sombre className="h-5 w-1/2" />
      </div>
    </ZoneChargement>
  )
}

// L'écran de l'application pendant qu'on vérifie la connexion (barre du haut + contenu)
export function SqueletteApplication() {
  return (
    <ZoneChargement libelle="Chargement de votre espace…" className="min-h-dvh">
      <div className="border-b border-encre/10">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Bloc className="h-7 w-28" />
          <Bloc className="h-8 w-28" />
          <Bloc className="ml-auto size-8 rounded-full" />
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <Bloc className="h-11 w-64" />
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => <SqueletteCarteEvenement key={n} />)}
        </div>
      </div>
    </ZoneChargement>
  )
}

// Le tableau de bord : bonjour, 3 chiffres, les prochains événements et la colonne de droite
export function SqueletteTableauDeBord() {
  return (
    <ZoneChargement libelle="Chargement du tableau de bord…">
      <Bloc className="h-3 w-40" />
      <Bloc className="mt-3 h-12 w-72" />
      <Bloc className="mt-3 h-4 w-60" />
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[1, 2, 3, 4].map((n) => <Bloc key={n} className="h-24 rounded-3xl" />)}
      </div>
      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Bloc className="h-8 w-56" />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {[1, 2].map((n) => <SqueletteCarteEvenement key={n} />)}
          </div>
        </div>
        <div className="space-y-4">
          <Bloc className="h-40 rounded-3xl" />
          <Bloc className="h-48 rounded-3xl" />
        </div>
      </div>
    </ZoneChargement>
  )
}

// La liste « Mes groupes » (même forme que les cartes de la page Groupes)
export function SqueletteGroupes() {
  return (
    <ZoneChargement libelle="Chargement des groupes…" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((n) => (
        <div key={n} className="flex gap-4 rounded-3xl bg-creme p-5">
          <Bloc className="size-16 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-3 pt-1">
            <Bloc className="h-6 w-2/3" />
            <Bloc className="h-3 w-full" />
            <Bloc className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </ZoneChargement>
  )
}

// La page d'un groupe : l'en-tête puis la liste des membres
export function SqueletteGroupe() {
  return (
    <ZoneChargement libelle="Chargement du groupe…">
      <Bloc className="h-4 w-28" />
      <div className="mt-6 flex items-center gap-5">
        <Bloc className="size-24 shrink-0 rounded-3xl" />
        <div className="flex-1 space-y-3">
          <Bloc className="h-10 w-1/2" />
          <Bloc className="h-4 w-2/3" />
        </div>
      </div>
      <div className="mt-10 flex items-center justify-between">
        <Bloc className="h-8 w-40" />
        <Bloc className="h-12 w-44" />
      </div>
      <div className="mt-4 divide-y divide-encre/10 rounded-3xl bg-creme px-6">
        {[1, 2, 3].map((n) => (
          <div key={n} className="flex items-center gap-3 py-4">
            <Bloc className="size-10 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Bloc className="h-4 w-1/3" />
              <Bloc className="h-3 w-1/2" />
            </div>
            <Bloc className="h-6 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </ZoneChargement>
  )
}

// L'onglet Budget : l'en-tête, les trois chiffres clés, puis la liste des dépenses à côté du graphique
export function SqueletteBudget() {
  return (
    <ZoneChargement libelle="Chargement du budget…">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Bloc className="h-8 w-48" />
          <Bloc className="mt-2 h-3 w-56" />
        </div>
        <Bloc className="h-11 w-44" />
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="rounded-3xl bg-creme p-5">
            <Bloc className="h-3 w-20" />
            <Bloc className="mt-3 h-8 w-28" />
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_18rem]">
        <div className="min-w-0 space-y-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="flex items-center gap-3 rounded-2xl bg-creme p-3 pl-4">
              <Bloc className="size-10 shrink-0" />
              <div className="flex-1 space-y-2">
                <Bloc className="h-4 w-1/2" />
                <Bloc className="h-3 w-3/4" />
              </div>
              <Bloc className="h-4 w-16" />
            </div>
          ))}
        </div>
        <div className="min-w-0 space-y-3 rounded-3xl bg-creme p-5">
          <Bloc className="h-5 w-32" />
          {[1, 2, 3].map((n) => <Bloc key={n} className="h-3 w-full rounded-full" />)}
        </div>
      </div>
    </ZoneChargement>
  )
}

// L'onglet Album : l'en-tête, la zone d'envoi, puis la grille de miniatures carrées
export function SqueletteAlbum() {
  return (
    <ZoneChargement libelle="Chargement de l'album…">
      <Bloc className="h-8 w-28" />
      <Bloc className="mt-2 h-3 w-40" />
      <Bloc className="mt-6 h-36 w-full rounded-3xl" />
      <div className="mt-6 grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-5">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <Bloc key={n} className="aspect-square w-full" />)}
      </div>
    </ZoneChargement>
  )
}

// Une conversation : la zone pour écrire, puis quelques messages (un avatar rond et une bulle)
export function SqueletteEchanges() {
  return (
    <ZoneChargement libelle="Chargement des messages…" className="space-y-5">
      <Bloc className="h-16 w-full rounded-2xl" />
      {['w-3/4', 'w-1/2', 'w-2/3'].map((largeur) => (
        <div key={largeur} className="flex gap-3">
          <Bloc className="size-10 shrink-0 rounded-full" />
          <Bloc className={`h-16 rounded-2xl ${largeur}`} />
        </div>
      ))}
    </ZoneChargement>
  )
}

// Les sondages : deux cartes, avec une question et trois options
export function SqueletteSondages() {
  return (
    <ZoneChargement libelle="Chargement des sondages…">
      <Bloc className="h-9 w-40" />
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        {[1, 2].map((carte) => (
          <div key={carte} className="rounded-3xl bg-creme p-5 sm:p-6">
            <Bloc className="h-4 w-32" />
            <Bloc className="mt-2 h-7 w-2/3" />
            <div className="mt-5 space-y-2">
              {[1, 2, 3].map((option) => <Bloc key={option} className="h-12 w-full" />)}
            </div>
          </div>
        ))}
      </div>
    </ZoneChargement>
  )
}

// Le centre de notifications : une liste de lignes (une pastille ronde et deux lignes de texte)
export function SqueletteNotifications() {
  return (
    <ZoneChargement libelle="Chargement des notifications…" className="space-y-2">
      {[1, 2, 3, 4, 5].map((n) => (
        <div key={n} className="flex items-start gap-3 rounded-2xl bg-creme p-4">
          <Bloc className="size-10 shrink-0 rounded-full" />
          <div className="flex-1">
            <Bloc className="h-4 w-4/5" />
            <Bloc className="mt-2 h-3 w-24" />
          </div>
        </div>
      ))}
    </ZoneChargement>
  )
}

// Administration, vue d'ensemble : quatre cartes de chiffres, puis le graphique et la répartition
export function SqueletteStatistiques() {
  return (
    <ZoneChargement libelle="Chargement des chiffres…" className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="rounded-3xl bg-creme p-5">
            <Bloc className="h-4 w-24" />
            <Bloc className="mt-3 h-8 w-16" />
            <Bloc className="mt-2 h-3 w-32" />
          </div>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
        <Bloc className="h-64 rounded-3xl" />
        <Bloc className="h-64 rounded-3xl" />
      </div>
    </ZoneChargement>
  )
}

// Administration : une liste de lignes (comptes, signalements, journal)
export function SqueletteListeAdmin() {
  return (
    <ZoneChargement className="space-y-2">
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="flex items-center gap-3 rounded-2xl bg-creme p-4">
          <Bloc className="size-10 shrink-0 rounded-full" />
          <div className="flex-1">
            <Bloc className="h-4 w-40" />
            <Bloc className="mt-2 h-3 w-56 max-w-full" />
          </div>
          <Bloc className="hidden h-10 w-28 sm:block" />
        </div>
      ))}
    </ZoneChargement>
  )
}
