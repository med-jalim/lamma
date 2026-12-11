import Logo from './components/Logo'

// Page provisoire : elle sera remplacée par le routeur (React Router)
function App() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-6 p-6">
      <Logo forme="vertical" className="h-40" />
      <p>On se retrouve quand ?</p>
      <button className="bg-orange text-encre font-medium rounded-xl px-5 py-2">
        Créer un compte
      </button>
    </main>
  )
}

export default App
