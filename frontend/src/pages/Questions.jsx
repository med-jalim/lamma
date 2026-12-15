import { Mail } from 'lucide-react'
import Seo from '../components/Seo'
import QuestionsFrequentes from '../components/public/QuestionsFrequentes'
import AppelFinal from '../components/public/AppelFinal'

// Page « Questions fréquentes » : toutes les questions, et l'adresse pour en poser une autre
function Questions() {
  return (
    <>
      <Seo
        titre="Questions fréquentes"
        description="Invités sans compte, liste d'attente, rappels, tâches, co-organisateurs, confidentialité : les réponses à vos questions sur Lamma."
        chemin="/questions"
      />
      <section className="mx-auto max-w-3xl px-4 pt-10 sm:px-6 lg:pt-16">
        <h1 className="font-titre text-5xl leading-[1] sm:text-7xl">Questions fréquentes</h1>
        <p className="mt-6 text-lg leading-relaxed text-encre/70">Tout ce qu'on nous demande sur Lamma, en quelques lignes.</p>
        <div className="mt-12"><QuestionsFrequentes toutes /></div>
        <div className="mt-10 flex flex-col gap-2 rounded-3xl border-2 border-dashed border-encre/15 p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-medium">Votre question n'est pas dans la liste ?</p>
          <a href="mailto:info@uselamma.com" className="flex items-center gap-2 font-medium text-menthe hover:underline">
            <Mail size={18} /> info@uselamma.com
          </a>
        </div>
      </section>
      <AppelFinal />
    </>
  )
}

export default Questions
