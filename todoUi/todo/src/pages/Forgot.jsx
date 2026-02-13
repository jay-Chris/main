import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getUser, createResetToken, isRateLimited } from '../lib/auth'

export default function Forgot(){
  const [email,setEmail]=useState('')
  const [sent,setSent]=useState(false)
  const [debugLink, setDebugLink] = useState('')

  function handle(e){
    e.preventDefault()
    if(isRateLimited(`forgot_${email}`, 6, 60*60*1000)){
      // still show generic message
      setSent(true)
      return
    }
    // Always show the same message to avoid account enumeration
    const user = getUser(email)
    if(user){
      const token = createResetToken(email)
      // Simulate sending email by printing link to console (dev)
      const link = `${window.location.origin}/reset/${token}`
      console.log('Reset link (dev):', link)
      setDebugLink(link)
    }
    setSent(true)
  }

  return (
    <div className="card auth-card">
      <h3>Reset your password</h3>
      <p className="muted small">Enter your email and we'll send a secure reset link.</p>
      {!sent ? (
        <form onSubmit={handle}>
          <div className="form-row">
            <label>Email</label>
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
          </div>
          <div style={{display:'flex',gap:8}}>
            <button className="primary">Send reset link</button>
          </div>
        </form>
      ) : (
        <div>
          <p className="muted">If an account exists for this email, you'll receive a reset link shortly.</p>
          <p className="muted small">(For development the reset link is logged to the console.)</p>
          {debugLink && <div style={{marginTop:8}}><a href={debugLink}>{debugLink}</a></div>}
          <div style={{marginTop:12}}><Link to="/login">Back to login</Link></div>
        </div>
      )}
    </div>
  )
}
