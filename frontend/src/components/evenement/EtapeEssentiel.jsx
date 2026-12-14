import Champ from '../Champ'
import IconeCategorie from '../IconeCategorie'
import EnTeteEtape from './EnTeteEtape'

// Étape 1 : le titre, la catégorie et la description
function EtapeEssentiel({ formulaire, modifier, erreurs, categories }) {
  return (
    <>
      <EnTeteEtape question="Qu'est-ce qu'on organise ?" aide="Un titre clair aide vos invités à reconnaître l'événement." />

      <div className="space-y-6">
        <Champ label="Titre" name="titre" placeholder="Anniversaire de Sara" autoComplete="off"
          value={formulaire.titre} onChange={modifier} erreur={erreurs.titre} />

        {/* Catégorie : des boutons radio dessinés comme des étiquettes avec icône */}
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Catégorie</legend>
          {/* Pendant le chargement (ou si l'API ne répond pas), on l'explique au lieu d'un espace vide */}
          {categories.length === 0 && (
            <p className="text-sm text-encre/60">Chargement des catégories… Si rien n'apparaît, rechargez la page.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {categories.map((categorie) => {
              const choisie = String(formulaire.categorie_id) === String(categorie.id)
              return (
                <label key={categorie.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-full border-2 px-4 py-2 text-sm transition
                    has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-orange
                    ${choisie ? 'border-encre bg-encre text-creme' : 'border-encre/10 hover:border-encre/30'}`}>
                  <input type="radio" name="categorie_id" value={categorie.id} checked={choisie} onChange={modifier} className="sr-only" />
                  <IconeCategorie nom={categorie.icone} /> {categorie.libelle}
                </label>
              )
            })}
          </div>
          {erreurs.categorie_id && <p className="mt-1.5 text-sm text-grenade">{erreurs.categorie_id}</p>}
        </fieldset>

        <div>
          <label htmlFor="description" className="mb-1.5 block text-sm font-medium">
            Description <span className="font-normal text-encre/50">(facultatif)</span>
          </label>
          <textarea id="description" name="description" rows={4} placeholder="Le programme, ce qu'il faut apporter…"
            value={formulaire.description} onChange={modifier}
            className="w-full rounded-xl border-2 border-encre/10 bg-creme px-4 py-3 outline-none transition-colors hover:border-encre/25 focus:border-orange" />
        </div>
      </div>
    </>
  )
}

export default EtapeEssentiel
