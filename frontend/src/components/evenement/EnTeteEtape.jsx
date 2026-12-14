/*
  Titre d'une étape de l'assistant : une question et une phrase d'aide.
  tabIndex={-1} : le titre peut recevoir le focus quand l'étape change (lecteurs d'écran).
*/
function EnTeteEtape({ question, aide }) {
  return (
    <div className="mb-8">
      <h2 tabIndex={-1} className="titre-etape font-titre text-3xl outline-none sm:text-4xl">{question}</h2>
      {aide && <p className="mt-2 text-encre/60">{aide}</p>}
    </div>
  )
}

export default EnTeteEtape
