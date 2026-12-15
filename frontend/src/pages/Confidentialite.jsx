import Seo from '../components/Seo'
import EnTetePublic from '../components/public/EnTetePublic'
import PiedDePage from '../components/public/PiedDePage'

// Chaque partie : un titre et ses paragraphes. Le texte décrit ce que l'application fait vraiment.
const parties = [
  {
    titre: 'Les données que nous gardons',
    textes: [
      'Votre compte : votre prénom, votre nom, votre adresse e-mail et votre mot de passe. Le mot de passe est enregistré sous forme chiffrée (haché) : personne, même nous, ne peut le lire.',
      'Vos événements : titre, date, lieu, description, tâches, ainsi que les adresses e-mail des personnes que vous invitez et leurs réponses (venue, nombre d\'accompagnants, régime alimentaire s\'ils le précisent).',
    ],
  },
  {
    titre: 'À quoi elles servent',
    textes: [
      'Uniquement à faire fonctionner Lamma : vous connecter, envoyer les invitations et les rappels, afficher les réponses et les tâches. Nous ne vendons aucune donnée et il n\'y a pas de publicité.',
    ],
  },
  {
    titre: 'Cookies et mesure d\'audience',
    textes: [
      'Lamma n\'utilise ni cookie publicitaire ni outil de mesure d\'audience. Pour rester connecté, une clé de session est enregistrée dans votre navigateur ; elle disparaît quand vous vous déconnectez.',
    ],
  },
  {
    titre: 'Où elles sont hébergées',
    textes: [
      'Le site est hébergé par Vercel, le serveur et la base de données par Railway. Les e-mails sont envoyés avec Resend.',
    ],
  },
  {
    titre: 'Vos droits',
    textes: [
      'Vous pouvez demander à consulter, corriger ou supprimer vos données (loi marocaine n° 09-08 relative à la protection des personnes physiques à l\'égard du traitement des données à caractère personnel).',
      'Lamma est un projet étudiant de l\'EMSI, réalisé par Mohamed Jalim, Nihad Elazzaoui et Youness Bilali. Pour toute demande, contactez l\'équipe du projet.',
    ],
  },
]

// Page « Confidentialité » : ce que Lamma fait de vos données
function Confidentialite() {
  return (
    <div>
      <Seo titre="Confidentialité" description="Les données que Lamma garde, à quoi elles servent, où elles sont hébergées et quels sont vos droits." chemin="/confidentialite" />
      <EnTetePublic />
      <main className="mx-auto max-w-3xl px-4 pt-10 sm:px-6">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-menthe">Mis à jour le 15 décembre 2026</p>
        <h1 className="mt-4 font-titre text-5xl leading-tight sm:text-6xl">Confidentialité</h1>
        <p className="mt-5 text-lg leading-relaxed text-encre/70">En bref : nous gardons le minimum pour organiser vos événements, et rien d'autre.</p>

        <div className="mt-12 space-y-10">
          {parties.map((partie) => (
            <section key={partie.titre}>
              <h2 className="font-titre text-2xl">{partie.titre}</h2>
              {partie.textes.map((texte) => <p key={texte} className="mt-3 leading-relaxed text-encre/75">{texte}</p>)}
            </section>
          ))}
        </div>
      </main>
      <PiedDePage />
    </div>
  )
}

export default Confidentialite
