import { Circle, CircleCheck, LoaderCircle, Square, SquareCheck, Trophy } from 'lucide-react'
import Avatar from '../Avatar'
import { texteOption } from '../../utils/sondages'

/*
  Une option d'un sondage, avec sa barre de résultat.
  - Vote possible : c'est un bouton, un toucher enregistre le vote (ou le retire).
  - Sinon (sondage clos, ou pas le droit de voter) : c'est une simple ligne.
*/
function OptionSondage({ sondage, option, votable, enCours, bloquee, onChoisir }) {
  const votes = option.votants.length
  const part = sondage.nb_votants > 0 ? votes / sondage.nb_votants : 0 // entre 0 et 1

  // Rond pour un choix unique, carré pour plusieurs choix (comme les cases d'un formulaire)
  const IconeVide = sondage.choix_multiple ? Square : Circle
  const IconeCochee = sondage.choix_multiple ? SquareCheck : CircleCheck

  let Icone = option.choisie ? IconeCochee : IconeVide
  if (option.gagnante) Icone = Trophy
  if (enCours) Icone = LoaderCircle

  const contenu = (
    <>
      {/* La barre : un fond coloré, réduit selon la part des votes */}
      <span aria-hidden="true" style={{ transform: `scaleX(${part})` }}
        className={`absolute inset-0 origin-left transition-transform duration-300 ${option.gagnante ? 'bg-orange/25' : 'bg-menthe/15'}`} />
      <span className="relative flex min-h-12 items-center gap-3 px-3 py-2 text-left">
        <Icone size={20} aria-hidden="true"
          className={`shrink-0 ${enCours ? 'animate-spin' : ''} ${option.choisie || option.gagnante ? 'text-menthe' : 'text-encre/40'}`} />
        <span className={`min-w-0 flex-1 break-words ${option.gagnante || option.choisie ? 'font-medium' : ''}`}>
          {texteOption(sondage.type, option.libelle)}
          {option.gagnante && <span className="sr-only"> (option gagnante)</span>}
        </span>
        <span aria-hidden="true" className="flex -space-x-2">
          {option.votants.slice(0, 3).map((personne) => (
            <Avatar key={personne.id} utilisateur={personne} taille="size-7" className="border-2 border-creme text-xs" />
          ))}
        </span>
        <span className="min-w-5 text-right text-sm font-medium tabular-nums">
          {votes}<span className="sr-only"> {votes > 1 ? 'votes' : 'vote'}</span>
        </span>
      </span>
    </>
  )

  const classe = `relative block w-full overflow-hidden rounded-xl border-2 ${option.choisie ? 'border-menthe' : 'border-encre/10'}`

  if (!votable) {
    return <div className={classe}>{contenu}</div>
  }
  return (
    <button type="button" onClick={onChoisir} disabled={bloquee} aria-pressed={option.choisie}
      className={`${classe} cursor-pointer transition enabled:active:scale-[0.99] enabled:hover:border-menthe/60 disabled:cursor-wait`}>
      {contenu}
    </button>
  )
}

export default OptionSondage
