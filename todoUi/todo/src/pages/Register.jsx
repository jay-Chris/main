import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { apiCall } from '../lib/api'

function validatePassword(p){
  const okLen = p.length >= 8
  const hasLetter = /[A-Za-z]/.test(p)
  const hasNumber = /[0-9]/.test(p)
  return { ok: okLen && hasLetter && hasNumber, okLen, hasLetter, hasNumber }
}

export default function Register({ onAuth }){
  const [email,setEmail]=useState('')
  const [username,setUsername]=useState('')
  const [password,setPassword]=useState('')
  const [confirm,setConfirm]=useState('')
  const [err,setErr]=useState('')
  const nav = useNavigate()

  async function handle(e){
    e.preventDefault()
    setErr('')
    if(password !== confirm) return setErr('Passwords do not match')
    const v = validatePassword(password)
    if(!v.ok) return setErr('Password does not meet requirements')
    try {
      const data = await apiCall('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name: username, email, password, password_confirmation: confirm })
      })

      localStorage.setItem('token', data.token);
      localStorage.setItem('auth', JSON.stringify({ email: data.email, userId: data.userId, username: data.username }));
      onAuth({ email: data.email, userId: data.userId, username: data.username });

      // Redirect to todo
      nav('/todo');
    } catch (error) {
      // Prefer validation errors sent by backend
      if (error && error.body && error.body.errors) {
        const msgs = Object.values(error.body.errors).flat().join(' ');
        setErr(msgs || error.message || 'An error occurred');
      } else if (error && error.body && error.body.error) {
        setErr(error.body.error || error.message || 'An error occurred')
      } else {
        setErr(error.message || 'An error occurred');
      }
    }
  }

  const strength = (()=>{
    const v = validatePassword(password)
    if(!password) return ''
    if(v.ok) return 'Strong'
    if(v.okLen && (v.hasLetter || v.hasNumber)) return 'Weak'
    return 'Very weak'
  })()

  const canSubmit = (()=>{
    
    if(!username || !username.trim()) return false
    if(!password || !confirm) return false
    if(password !== confirm) return false
    const v = validatePassword(password)
    return v.ok
  })()

  return (
    <div className="card auth-card">
      <h3>Create your Listful account</h3>
      <p className="muted small">Takes less than a minute. We don't sell your data. Ever.</p>
      <form onSubmit={handle}>
        <div className="form-row">
          <label>Username</label>
          <input value={username} onChange={e=>setUsername(e.target.value)} placeholder="Choose a username (optional)" />
        </div>
        <div className="form-row">
          <label>Email</label>
          <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
        </div>
        <div className="form-row">
          <label>Password</label>
          <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
          <div className="muted small">Minimum 8 characters, and include letters and numbers. {strength && <span className="ml-8">Strength: {strength}</span>}</div>
        </div>
        <div className="form-row">
          <label>Confirm password</label>
          <input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} required />
        </div>
        <div className="flex-gap-8">
          <button className="primary" disabled={!canSubmit} aria-disabled={!canSubmit}>Create account</button>
        </div>
        {err && <div className="muted mt-8">{err}</div>}
      </form>
      <div className="muted small mt-12">Have an account? <Link to="/login">Sign in</Link></div>
    </div>
  )
}
