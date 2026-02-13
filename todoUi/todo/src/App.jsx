import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Header from './components/Header'
import Shortcuts from './components/Shortcuts'
import registerServiceWorker from './registerServiceWorker'
import Login from './pages/Login'
import Register from './pages/Register'
import Forgot from './pages/Forgot'
import Todo from './pages/Todo'
import SignedOut from './pages/SignedOut'
import Reset from './pages/Reset'
import Footer from './components/Footer'
import './App.css'
import { apiCall } from './lib/api'

function getAuth() {
  try { return JSON.parse(localStorage.getItem('auth')) } catch { return null }
}

function App() {
  const [user, setUser] = useState(getAuth())
  const [dark, setDark] = useState(() => !!localStorage.getItem('theme_dark'))

  // Restore session if token exists but auth not present
  useEffect(() => {
    async function restore() {
      try {
        const token = localStorage.getItem('token')
        if (!token) return
        if (!user) {
          const me = await apiCall('/user/me')
          if (me) setUser({ email: me.email, userId: me.id, username: me.username })
        }
      } catch (e) {
        // invalid token — remove it
        localStorage.removeItem('token')
        localStorage.removeItem('auth')
        setUser(null)
      }
    }
    restore()
  }, [])

  function onSignOut() {
    localStorage.removeItem('auth')
    localStorage.removeItem('token')
    setUser(null)
    window.location.href = '/login'
  }

  function toggleDark(){
    const next = !dark
    setDark(next)
    try{ if(next) localStorage.setItem('theme_dark', '1'); else localStorage.removeItem('theme_dark') }catch{}
    document.documentElement.classList.toggle('dark', next)
  }
  // apply initial theme
  if(typeof document !== 'undefined'){
    document.documentElement.classList.toggle('dark', dark)
  }

  // register optional service worker for offline support
  try{ if(typeof window !== 'undefined') registerServiceWorker() }catch(e){}

  return (
    <BrowserRouter>
      <div className="container">
        <Header user={user} onSignOut={onSignOut} toggleDark={toggleDark} dark={dark} />
        <Shortcuts />
        <main>
          <Routes>
            <Route path="/login" element={user ? <Navigate to="/todo" replace /> : <Login onAuth={(u)=>setUser(u)} />} />
            <Route path="/register" element={user ? <Navigate to="/todo" replace /> : <Register onAuth={(u)=>setUser(u)} />} />            <Route path="/forgot" element={<Forgot />} />
            <Route path="/reset" element={<Reset />} />
            <Route path="/signed-out" element={<SignedOut />} />

            <Route path="/todo" element={user ? <Todo user={user} /> : <Navigate to="/login" replace />} />
            <Route path="/" element={user ? <Navigate to="/todo" replace /> : <Navigate to="/login" replace />} />
            <Route path="*" element={user ? <Navigate to="/todo" replace /> : <Navigate to="/login" replace />} />
          </Routes>
        </main>

      </div>
      <Footer />
    </BrowserRouter>
  )
}

export default App
