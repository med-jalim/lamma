/*
  Transforme une erreur renvoyée par l'API Laravel en messages simples à afficher.
  - Erreur 422 (validation) : Laravel renvoie { errors: { email: ["message"], ... } }
  - Autres erreurs : Laravel renvoie { message: "..." }
*/

// Renvoie un objet { nomDuChamp: "premier message" }, par exemple { email: "Le champ e-mail est obligatoire." }
export function erreursDesChamps(erreur) {
  const erreurs = erreur.response?.data?.errors ?? {}
  const resultat = {}
  for (const champ in erreurs) {
    resultat[champ] = erreurs[champ][0]
  }
  return resultat
}

// Renvoie un message général à afficher en haut du formulaire
export function messageGeneral(erreur) {
  if (!erreur.response) {
    return 'Impossible de joindre le serveur. Vérifiez votre connexion Internet.'
  }
  if (erreur.response.status === 429) {
    return 'Trop de tentatives. Attendez une minute puis réessayez.'
  }
  if (erreur.response.data?.errors) {
    return '' // erreurs de champs : elles sont affichées sous chaque champ
  }
  return erreur.response.data?.message ?? 'Une erreur est survenue. Réessayez.'
}
