/*
  Un champ de formulaire avec son étiquette et son message d'erreur.
  Exemple : <Champ label="E-mail" name="email" type="email" value={email} onChange={...} erreur={erreurs.email} />
  Les autres propriétés (autoComplete, required...) sont transmises à l'input avec {...autres}.
  className permet d'ajouter des classes en plus de celles du champ.
*/
function Champ({ label, name, erreur, aide, className = '', children, ...autres }) {
  const idErreur = `${name}-erreur`

  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>

      <div className="relative">
        <input
          id={name}
          name={name}
          aria-invalid={erreur ? 'true' : 'false'}
          aria-describedby={erreur ? idErreur : undefined}
          className={`h-12 w-full rounded-xl border-2 bg-creme px-4 text-base outline-none transition-colors duration-200
            placeholder:text-encre/35 focus:border-orange
            ${erreur ? 'border-grenade' : 'border-encre/10 hover:border-encre/25'} ${className}`}
          {...autres}
        />
        {/* children : par exemple le bouton « afficher le mot de passe » */}
        {children}
      </div>

      {aide && !erreur && <p className="mt-1.5 text-sm text-encre/60">{aide}</p>}
      {erreur && (
        <p id={idErreur} className="apparaitre mt-1.5 text-sm text-grenade">
          {erreur}
        </p>
      )}
    </div>
  )
}

export default Champ
