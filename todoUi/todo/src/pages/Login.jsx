import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { apiCall } from '../lib/api'

export default function Login({ onAuth }) {
  const [identifier,setIdentifier] = useState('')
  const [password,setPassword] = useState('')
  const [err,setErr] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(false)
  const [loading, setLoading] = useState(false)
  const nav = useNavigate()

  async function handle(e){
    e.preventDefault()
    setErr('')
    setLoading(true)
    try {
      const data = await apiCall('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: identifier, password })
      })

      localStorage.setItem('token', data.token);
      localStorage.setItem('auth', JSON.stringify({ email: data.email, userId: data.userId, username: data.username }));
      if(remember) localStorage.setItem('remember_device', '1')
      onAuth({ email: data.email, userId: data.userId, username: data.username });
      nav('/todo');
    } catch (error) {
      // Prefer backend-provided structured errors
      if (error && error.body && error.body.error) setErr(error.body.error)
      else setErr(error.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const canSubmit = (()=>{
    if(!identifier || !identifier.trim()) return false
    if(!password) return false
    return true
  })()

  return (
    <div className="card auth-card">
      <h3>Welcome back to Listful</h3>
      <p className="muted small">Sign in to continue securely.</p>
      <form onSubmit={handle}>
        <div className="form-row">
          <label>Username or email</label>
          <input value={identifier} onChange={e=>setIdentifier(e.target.value)} required />
        </div>
        <div className="form-row">
          <label>Password</label>
          <div className="flex-gap-8">
            <input type={show? 'text' : 'password'} value={password} onChange={e=>setPassword(e.target.value)} required />
              <button type="button" onClick={()=>setShow(s=>!s)} className="inline-flex-center-gap-8" aria-pressed={show} aria-label={show? 'Hide password' : 'Show password'}>
                {show ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M17.94 17.94A10.03 10.03 0 0 1 12 19c-6 0-10-7-10-7 .95-1.7 2.2-3.18 3.66-4.35M1 1l22 22" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M9.88 9.88A3 3 0 0 0 14.12 14.12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </button>
          </div>
        </div>
        <div className="row-space-between">
          <label className="flex-align-center-gap-8"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)} /> Remember this device</label>
          <Link to="/forgot" className="muted">Forgot password?</Link>
        </div>
        <div className="mt-12">
          <button className="primary" disabled={!identifier || !password || loading} aria-disabled={!identifier || !password || loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </div>
        {err && <div className="muted mt-8" style={{color: 'red'}}>{err}</div>}
      </form>
      <div className="muted small mt-12">Don't have an account? <Link to="/register">Create an account</Link></div>
    </div>
  )
}
