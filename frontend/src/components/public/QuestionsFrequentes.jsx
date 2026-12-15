import { ChevronDown } from 'lucide-react'
import { questions } from '../../data/questions'

/*
  La liste des questions fréquentes, ouvrable une par une.
  - toutes : faux sur l'accueil (seulement les questions marquées « accueil »), vrai sur la page /questions
  <details> ouvre et ferme la réponse sans JavaScript ; on remplace seulement sa flèche par la nôtre.
  Le bloc JSON-LD (FAQPage) donne les mêmes questions à Google et aux moteurs d'IA.
*/
function QuestionsFrequentes({ toutes = false }) {
  const liste = toutes ? questions : questions.filter((q) => q.accueil)

  const donneesStructurees = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: liste.map((q) => ({
      '@type': 'Question',
      name: q.question,
      acceptedAnswer: { '@type': 'Answer', text: q.reponse },
    })),
  }

  return (
    <div className="divide-y divide-encre/10 rounded-3xl bg-creme px-6">
      {liste.map((q) => (
        <details key={q.question} className="group py-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium [&::-webkit-details-marker]:hidden">
            {q.question}
            <ChevronDown size={20} className="shrink-0 text-encre/50 transition-transform duration-300 group-open:rotate-180" />
          </summary>
          <p className="mt-3 max-w-2xl leading-relaxed text-encre/70">{q.reponse}</p>
        </details>
      ))}
      <script type="application/ld+json">{JSON.stringify(donneesStructurees)}</script>
    </div>
  )
}

export default QuestionsFrequentes
