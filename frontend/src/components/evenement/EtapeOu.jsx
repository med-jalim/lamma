import Champ from '../Champ'
import EnTeteEtape from './EnTeteEtape'

// Étape 3 : le lieu
function EtapeOu({ formulaire, modifier, erreurs }) {
  return (
    <>
      <EnTeteEtape question="Où se retrouve-t-on ?" aide="Le nom suffit pour commencer. L'adresse et la carte aident vos invités à venir." />

      <div className="space-y-5">
        <Champ label="Nom du lieu" name="lieu_nom" placeholder="Chez Sara, Café Clock…"
          value={formulaire.lieu_nom} onChange={modifier} erreur={erreurs.lieu_nom} />
        <Champ label="Adresse" name="lieu_adresse" placeholder="12 rue des Orangers, Rabat" aide="Facultatif"
          value={formulaire.lieu_adresse} onChange={modifier} erreur={erreurs.lieu_adresse} />
        <Champ label="Lien de la carte" name="lien_carte" type="url" placeholder="https://maps.google.com/…"
          aide="Facultatif : copiez le lien de partage de Google Maps."
          value={formulaire.lien_carte} onChange={modifier} erreur={erreurs.lien_carte} />
      </div>
    </>
  )
}

export default EtapeOu
