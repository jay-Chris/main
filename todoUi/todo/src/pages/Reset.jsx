import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { verifyResetToken, resetPassword, markResetTokenUsed } from '../lib/auth'

function validatePassword(p){
  const okLen = p.length >= 8
  const hasLetter = /[A-Za-z]/.test(p)
  const hasNumber = /[0-9]/.test(p)
  return okLen && hasLetter && hasNumber
}

export default function Reset(){
  const { token } = useParams()
  const [valid, setValid] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState('')
  const nav = useNavigate()

  const strength = (()=>{
    const v = (function(p){
      const okLen = p.length >= 8
      const hasLetter = /[A-Za-z]/.test(p)
      const hasNumber = /[0-9]/.test(p)
      return { ok: okLen && hasLetter && hasNumber, okLen, hasLetter, hasNumber }
    })(password)
    if(!password) return ''
    if(v.ok) return 'Strong'
    if(v.okLen && (v.hasLetter || v.hasNumber)) return 'Weak'
    return 'Very weak'
  })()

  useEffect(()=>{
    if(!token) return setValid(false)
    const res = verifyResetToken(token)
    if(res.ok){ setValid(true); setEmail(res.email) } else setValid(false)
  }, [token])

  function handle(e){
    e.preventDefault()
    if(!validatePassword(password)) return setErr('Password does not meet requirements')
    if(password !== confirm) return setErr('Passwords do not match')
    const r = resetPassword(email, password)
    if(!r.ok){
      if(r.reason === 'reuse') return setErr('New password cannot reuse a recent password')
      return setErr('Unable to reset password')
    }
    markResetTokenUsed(token)
    nav('/login')
  }

  if(valid === null) return null
  if(!valid) return (
    <div className="card auth-card">
      <h3>Invalid or expired link</h3>
      <p className="muted small">This reset link is invalid or expired. Request a new one.</p>
      <Link to="/forgot">Request new link</Link>
    </div>
  )

  return (
    <div className="card auth-card">
      <h3>Create a new password</h3>
      <p className="muted small">Token expires in 15 minutes. This link is single-use.</p>
      <form onSubmit={handle}>
        <div className="form-row">
          <label>New password</label>
          <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="new-password" />
          <div className="muted small">Minimum 8 characters, include letters and numbers. {strength && <span className="ml-8">Strength: {strength}</span>}</div>
        </div>
        <div className="form-row">
          <label>Confirm password</label>
          <input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} required />
        </div>
        <div className="flex-gap-8">
          <button className="primary">Update password</button>
        </div>
        {err && <div className="muted mt-8">{err}</div>}
      </form>
    </div>
  )
}
