import { Check, HelpCircle, LoaderCircle, X } from 'lucide-react'
import Alerte from '../Alerte'
import Champ from '../Champ'
import ChoixNombre from '../ChoixNombre'

// Les trois réponses possibles (INV-02), avec la couleur du bouton une fois choisi
const CHOIX = [
  { valeur: 'confirmee', libelle: 'Je viens', Icone: Check, couleur: 'border-menthe bg-menthe text-creme' },
  { valeur: 'peut_etre', libelle: 'Peut-être', Icone: HelpCircle, couleur: 'border-orange bg-orange text-encre' },
  { valeur: 'declinee', libelle: 'Je ne viens pas', Icone: X, couleur: 'border-encre bg-encre text-creme' },
]

// Le titre et le texte, selon la réponse enregistrée sur le serveur
const TEXTES = {
  sans_reponse: { titre: 'Vous venez ?', texte: 'Touchez votre réponse, elle est enregistrée tout de suite.' },
  confirmee: { titre: 'C\'est noté, vous venez !', texte: 'Un empêchement ? Changez votre réponse ici à tout moment.' },
  peut_etre: { titre: 'C\'est noté : peut-être', texte: 'Touchez « Je viens » quand vous serez sûr.' },
  declinee: { titre: 'C\'est noté, vous ne venez pas', texte: 'Merci d\'avoir prévenu. Vous pouvez encore changer d\'avis.' },
  liste_attente: { titre: 'Vous êtes sur la liste d\'attente', texte: 'C\'est complet pour l\'instant. Nous vous écrirons dès qu\'une place se libère.' },
}

/*
  La réponse d'un invité : un toucher suffit, il n'y a pas de bouton « Enregistrer ».
  - statut : la réponse enregistrée sur le serveur
  - reponse : { reponse, nb_accompagnants, regime }, ce qui est choisi à l'écran
  - etat : 'envoi' pendant l'enregistrement, 'ok' juste après
  - onRepondre(changement, delai) : enregistre ; le délai évite un envoi à chaque lettre ou à chaque « + »
*/
function CarteReponse({ statut, reponse, maxAccompagnants, etat, erreur, onRepondre }) {
  const vient = ['confirmee', 'peut_etre'].includes(reponse.reponse)

  return (
    <section aria-labelledby="titre-reponse">
      <h2 id="titre-reponse" className="text-balance font-titre text-3xl">{TEXTES[statut].titre}</h2>
      <p className="mt-1 text-pretty text-encre/70">{TEXTES[statut].texte}</p>

      <div className="mt-5 grid grid-cols-3 gap-2" role="group" aria-label="Votre réponse">
        {CHOIX.map(({ valeur, libelle, Icone, couleur }) => {
          const choisi = reponse.reponse === valeur
          return (
            <button key={valeur} type="button" aria-pressed={choisi} onClick={() => !choisi && onRepondre({ reponse: valeur })}
              className={`flex min-h-22 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-1 py-3 text-center text-sm font-medium leading-tight
                transition active:scale-[0.97] sm:text-base ${choisi ? couleur : 'border-encre/15 hover:border-encre/40'}`}>
              {choisi && etat === 'envoi'
                ? <LoaderCircle size={22} className="animate-spin" aria-hidden="true" />
                : <Icone size={22} aria-hidden="true" />}
              {libelle}
            </button>
          )
        })}
      </div>

      {/* Toujours présent (même vide) : le lecteur d'écran annonce le changement, et rien ne saute */}
      <p role="status" className="mt-2 flex h-5 items-center gap-1.5 text-sm text-menthe">
        {etat === 'envoi' && 'Enregistrement…'}
        {etat === 'ok' && <><Check size={15} aria-hidden="true" /> Enregistré</>}
      </p>
      {erreur && <div className="mt-2"><Alerte type="erreur">{erreur}</Alerte></div>}

      {/* INV-04 et INV-05 : seulement si on vient (ou peut-être) */}
      {vient && (
        <div className="apparaitre mt-4 space-y-5 border-t border-encre/10 pt-5">
          {maxAccompagnants > 0 && (
            <ChoixNombre label={`Combien de personnes avec vous ? (${maxAccompagnants} au plus)`} valeur={reponse.nb_accompagnants}
              min={0} max={maxAccompagnants} onChange={(n) => onRepondre({ nb_accompagnants: n }, 600)} />
          )}
          <Champ label="Régime ou allergies (facultatif)" name="regime" placeholder="Végétarien, sans gluten…" maxLength={255}
            value={reponse.regime} onChange={(e) => onRepondre({ regime: e.target.value }, 800)} />
        </div>
      )}
    </section>
  )
}

export default CarteReponse
