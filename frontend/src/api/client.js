import axios from 'axios'

/*
  Un seul client Axios pour toute l'application.
  - baseURL : l'adresse de l'API Laravel (lue dans le fichier .env)
  - le jeton de connexion est ajouté automatiquement à chaque requête
*/
const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { Accept: 'application/json' },
})

// Avant chaque requête : si un jeton est enregistré, on l'envoie à l'API
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default client
