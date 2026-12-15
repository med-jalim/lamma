import { ChevronDown } from 'lucide-react'

// Les questions fréquentes : chaque réponse décrit ce que Lamma fait vraiment
const questions = [
  {
    question: 'Mes invités doivent-ils créer un compte ?',
    reponse: 'Non. Chaque invité reçoit un e-mail avec son lien personnel : il répond « Je viens », « Peut-être » ou « Je ne viens pas » en un clic, sans mot de passe.',
  },
  {
    question: 'Que se passe-t-il quand il n\'y a plus de place ?',
    reponse: 'Les nouvelles réponses « Je viens » passent sur la liste d\'attente. Dès qu\'une place se libère, la première personne de la liste est confirmée et prévenue par e-mail.',
  },
  {
    question: 'Mes invités reçoivent-ils un rappel ?',
    reponse: 'Oui, si vous le souhaitez : ceux qui n\'ont pas encore répondu reçoivent un rappel 7 jours puis 2 jours avant l\'événement. La personne chargée d\'une tâche est aussi prévenue la veille de son échéance.',
  },
  {
    question: 'Peut-on organiser à plusieurs ?',
    reponse: 'Oui. Ajoutez des co-organisateurs : ils modifient l\'événement, invitent et répartissent les tâches avec vous.',
  },
  {
    question: 'Combien coûte Lamma ?',
    reponse: 'Rien. Lamma est gratuit, pour l\'organisateur comme pour les invités.',
  },
]

/*
  La section « Questions fréquentes » de l'accueil.
  <details> ouvre et ferme la réponse sans JavaScript ; on remplace seulement sa flèche par la nôtre.
  Le bloc JSON-LD (FAQPage) donne les mêmes questions à Google et aux moteurs d'IA.
*/
function QuestionsFrequentes() {
  const donneesStructurees = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: questions.map((q) => ({
      '@type': 'Question',
      name: q.question,
      acceptedAnswer: { '@type': 'Answer', text: q.reponse },
    })),
  }

  return (
    <section id="questions" className="mx-auto mt-28 max-w-3xl scroll-mt-8 px-4 sm:px-6" aria-labelledby="titre-questions">
      <h2 id="titre-questions" className="font-titre text-4xl sm:text-5xl">Questions fréquentes</h2>
      <div className="mt-8 divide-y divide-encre/10 rounded-3xl bg-creme px-6">
        {questions.map((q) => (
          <details key={q.question} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium [&::-webkit-details-marker]:hidden">
              {q.question}
              <ChevronDown size={20} className="shrink-0 text-encre/50 transition-transform duration-300 group-open:rotate-180" />
            </summary>
            <p className="mt-3 leading-relaxed text-encre/70">{q.reponse}</p>
          </details>
        ))}
      </div>
      <script type="application/ld+json">{JSON.stringify(donneesStructurees)}</script>
    </section>
  )
}

export default QuestionsFrequentes
