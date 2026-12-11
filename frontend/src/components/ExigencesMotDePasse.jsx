import { Check } from 'lucide-react'

// Les mêmes règles que le serveur (InscriptionRequest) : on les vérifie pendant la saisie
const regles = [
  { texte: '8 caractères minimum', estRespectee: (mdp) => mdp.length >= 8 },
  { texte: 'Une majuscule', estRespectee: (mdp) => /[A-Z]/.test(mdp) },
  { texte: 'Un chiffre', estRespectee: (mdp) => /[0-9]/.test(mdp) },
]

// Liste des règles : chaque règle devient verte quand elle est respectée
function ExigencesMotDePasse({ motDePasse }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-2" aria-label="Règles du mot de passe">
      {regles.map((regle) => {
        const ok = regle.estRespectee(motDePasse)
        return (
          <li
            key={regle.texte}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition-colors duration-300
              ${ok ? 'bg-menthe text-creme' : 'bg-encre/5 text-encre/60'}`}
          >
            <Check size={14} className={ok ? 'opacity-100' : 'opacity-30'} />
            {regle.texte}
            <span className="sr-only">{ok ? ' : respectée' : ' : pas encore'}</span>
          </li>
        )
      })}
    </ul>
  )
}

export default ExigencesMotDePasse
