import bcrypt from 'bcryptjs'

function now() { return Date.now() }

function load(key){ return JSON.parse(localStorage.getItem(key) || 'null') }
function save(key, v){ localStorage.setItem(key, JSON.stringify(v)) }

export function getUser(email){
  const users = JSON.parse(localStorage.getItem('users')||'[]')
  return users.find(u=> u.email === email)
}

export function getUserByUsername(username){
  const users = JSON.parse(localStorage.getItem('users')||'[]')
  return users.find(u=> u.username === username)
}

export function getUserByIdentifier(id){
  const users = JSON.parse(localStorage.getItem('users')||'[]')
  return users.find(u=> u.email === id || u.username === id)
}

export function saveUser(user){
  const users = JSON.parse(localStorage.getItem('users')||'[]')
  const idx = users.findIndex(u=> u.email === user.email)
  if(idx >= 0) users[idx] = user; else users.unshift(user)
  localStorage.setItem('users', JSON.stringify(users))
}

export function hashPassword(password){
  return bcrypt.hashSync(password, 10)
}

export function comparePassword(password, hash){
  return bcrypt.compareSync(password, hash)
}

// Rate limiting for login and reset requests: store timestamps and check
export function isRateLimited(key, limit=5, windowMs=15*60*1000){
  const keyName = `rl_${key}`
  const arr = JSON.parse(localStorage.getItem(keyName)||'[]')
  const cutoff = now() - windowMs
  const recent = arr.filter(t=> t > cutoff)
  if(recent.length >= limit) return true
  recent.push(now())
  localStorage.setItem(keyName, JSON.stringify(recent))
  return false
}

export function createResetToken(email){
  const token = Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)
  const tokenHash = bcrypt.hashSync(token, 10)
  const expiresAt = now() + 15*60*1000 // 15 minutes
  const list = JSON.parse(localStorage.getItem('reset_tokens')||'[]')
  list.push({ email, tokenHash, expiresAt, used:false })
  localStorage.setItem('reset_tokens', JSON.stringify(list))
  return token
}

export function verifyResetToken(token){
  const list = JSON.parse(localStorage.getItem('reset_tokens')||'[]')
  const nowT = now()
  for(const rec of list){
    if(rec.used) continue
    if(rec.expiresAt < nowT) continue
    if(bcrypt.compareSync(token, rec.tokenHash)){
      return { ok:true, email: rec.email }
    }
  }
  return { ok:false }
}

export function markResetTokenUsed(token){
  const list = JSON.parse(localStorage.getItem('reset_tokens')||'[]')
  for(const rec of list){
    if(rec.used) continue
    if(bcrypt.compareSync(token, rec.tokenHash)){
      rec.used = true
    }
  }
  localStorage.setItem('reset_tokens', JSON.stringify(list))
}

export function resetPassword(email, newPassword){
  const users = JSON.parse(localStorage.getItem('users')||'[]')
  const idx = users.findIndex(u=> u.email===email)
  if(idx === -1) return { ok:false }
  const user = users[idx]
  // disallow reuse of previous passwords
  if(user.passwordHashes){
    for(const h of user.passwordHashes){
      if(bcrypt.compareSync(newPassword, h)) return { ok:false, reason:'reuse' }
    }
  }
  if(!user.passwordHashes) user.passwordHashes = []
  user.passwordHashes.push(user.passwordHash)
  user.passwordHash = bcrypt.hashSync(newPassword, 10)
  users[idx] = user
  localStorage.setItem('users', JSON.stringify(users))
  return { ok:true }
}
