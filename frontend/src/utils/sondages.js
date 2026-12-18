import { CalendarDays, MapPin, Sparkles, Utensils } from 'lucide-react'
import { dateCourte } from './dates'

/*
  SON-01 : les quatre types de sondage.
  - question : la question proposée par défaut dans le formulaire
  - exemple  : le texte gris dans les champs des options
  - effet    : ce qui change sur l'événement quand on applique le résultat (SON-03)
*/
export const TYPES_SONDAGE = {
  date: {
    libelle: 'Date', Icone: CalendarDays, question: 'Quelle date vous arrange ?', exemple: '',
    effet: 'La date de l\'événement change (la durée reste la même) et chaque invité est prévenu par e-mail.',
  },
  lieu: {
    libelle: 'Lieu', Icone: MapPin, question: 'On se retrouve où ?', exemple: 'Chez Mima',
    effet: 'Le lieu de l\'événement change et chaque invité est prévenu par e-mail. Pensez à compléter l\'adresse.',
  },
  menu: {
    libelle: 'Menu', Icone: Utensils, question: 'On mange quoi ?', exemple: 'Couscous',
    effet: 'Le menu choisi est ajouté à la description de l\'événement.',
  },
  activite: {
    libelle: 'Activité', Icone: Sparkles, question: 'On fait quoi ensemble ?', exemple: 'Une balade',
    effet: 'L\'activité choisie est ajoutée à la description de l\'événement.',
  },
}

// Le texte d'une option : une date est enregistrée « 2027-01-10T19:00 », on l'affiche en français
export function texteOption(type, libelle) {
  return type === 'date' ? dateCourte(libelle) : libelle
}
